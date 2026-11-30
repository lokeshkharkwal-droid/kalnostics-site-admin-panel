'use client'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Modal, Button, Badge, Spinner } from '@/shared/ui'
import {
  changeTenantSubscriptionPlan,
  getTenantSubscriptionPlans,
  getTenantSubscriptionStatus,
  registerTenantWithSubscription,
  type IPlanFeature,
  type ISubscriptionClientRecord,
  type ISubscriptionCurrentPlan,
} from '../services/businesses.api'

/** Build a single-line address from the client-record parts (mirrors EzHealthTrack). */
function formatAddress(r: ISubscriptionClientRecord): string {
  const parts: string[] = []
  for (const p of [r.address, r.address_2, r.city, r.country]) {
    if (p) parts.push(p)
  }
  if (r.postcode) parts.push(`Pin: ${r.postcode}`)
  return parts.join(', ')
}

/** A short human date (or '—'). */
function fdt(value?: string | null): string {
  if (!value) return '—'
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? String(value) : d.toLocaleDateString('en-IN')
}

/** The feature codes listed on a plan / current-plan `features_json`. */
function featureChips(features?: IPlanFeature[]) {
  const codes = (features ?? []).map(f => f.feature).filter(Boolean)
  if (codes.length === 0) return <span className="text-sm text-notion-faint">—</span>
  return (
    <div className="flex flex-wrap gap-1">
      {codes.map(c => (
        <span key={c} className="rounded border border-notion-line2 bg-notion-bg px-1.5 py-0.5 text-xs text-notion-sub">
          {c}
        </span>
      ))}
    </div>
  )
}

/** One label/value row in the info tables. */
function InfoRow({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="flex gap-3 text-sm">
      <span className="w-32 shrink-0 text-notion-faint">{label}</span>
      <span className="min-w-0 break-words text-notion-text">{value || '—'}</span>
    </div>
  )
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <p className="text-xs font-semibold uppercase tracking-wide text-notion-sub">{children}</p>
}

/**
 * Business Subscription modal (SiteAdmin) — a React port of the legacy EzHealthTrack
 * `businessSubscription` screen. For a business registered on the Subscription
 * server it shows its Business Information, its current plan (plan info + included
 * features) and the Change Plan workflow (pick a plan → assign → refresh). A
 * business is registered here manually with the Register button — never
 * automatically on create.
 */
export function SubscriptionModal({ tenantId, name, onClose }: { tenantId: string; name: string; onClose: () => void }) {
  const qc = useQueryClient()

  const statusQuery = useQuery({
    queryKey: ['siteadmin', 'tenant-subscription-status', tenantId],
    queryFn: () => getTenantSubscriptionStatus(tenantId),
    enabled: !!tenantId,
  })
  const record: ISubscriptionClientRecord | null = statusQuery.data ?? null
  const isRegistered = !!record
  const currentPlan: ISubscriptionCurrentPlan | null = record && record.plan ? record.plan : null

  const plansQuery = useQuery({
    queryKey: ['siteadmin', 'tenant-subscription-plans', tenantId],
    queryFn: () => getTenantSubscriptionPlans(tenantId),
    enabled: !!tenantId && isRegistered,
  })

  const registerMutation = useMutation({
    mutationFn: () => registerTenantWithSubscription(tenantId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['siteadmin', 'tenant-subscription-status', tenantId] })
      qc.invalidateQueries({ queryKey: ['siteadmin', 'tenants'] })
    },
  })

  // Assign / change plan — mirrors EzHealthTrack: pick a plan, POST it (→ /orders),
  // then re-fetch the client record so the Current Plan block updates in place.
  const assignMutation = useMutation({
    mutationFn: (planId: string) => changeTenantSubscriptionPlan(tenantId, planId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['siteadmin', 'tenant-subscription-status', tenantId] })
      qc.invalidateQueries({ queryKey: ['siteadmin', 'tenant-subscription-plans', tenantId] })
      qc.invalidateQueries({ queryKey: ['siteadmin', 'tenants'] })
    },
  })
  const assigningId = assignMutation.isPending ? assignMutation.variables : null
  const plans = plansQuery.data ?? []

  return (
    <Modal
      title="Business Subscription"
      size="lg"
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={onClose} disabled={registerMutation.isPending}>
            Close
          </Button>
          {!isRegistered && (
            <Button
              size="sm"
              loading={registerMutation.isPending}
              disabled={statusQuery.isLoading}
              onClick={() => registerMutation.mutate()}
            >
              Register with Subscription
            </Button>
          )}
        </>
      }
    >
      <div className="space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <p className="font-medium text-notion-text">{name}</p>
            <p className="text-xs text-notion-faint">Subscription client registration &amp; plan</p>
          </div>
          {statusQuery.isLoading ? (
            <Spinner />
          ) : (
            <Badge variant={isRegistered ? 'success' : 'default'}>
              {isRegistered ? 'Registered' : 'Not registered'}
            </Badge>
          )}
        </div>

        {/* Not registered — manual registration prompt */}
        {!isRegistered && !statusQuery.isLoading && (
          <p className="rounded-md border border-notion-line2 bg-notion-bg px-3 py-2 text-sm text-notion-sub">
            This business is not registered on the Subscription server. Register it so its business
            details, plan and bills can be managed. (The business must have a subscription id — i.e. a
            legacy or exchange id.)
          </p>
        )}

        {isRegistered && record && (
          <>
            {/* 1 — Business Information (from the subscription client record) */}
            <section className="space-y-2 rounded-md border border-notion-line2 px-4 py-3">
              <SectionTitle>Business Information</SectionTitle>
              <div className="space-y-1.5">
                <InfoRow label="Business name" value={record.name} />
                <InfoRow label="Business code" value={record.code} />
                <InfoRow label="Address" value={formatAddress(record)} />
                <InfoRow label="Contact person" value={record.contact_person} />
                <InfoRow label="Email" value={record.contact_email} />
                <InfoRow label="Phone" value={record.contact_phone} />
              </div>
            </section>

            {/* 2 — Current Plan */}
            <section className="space-y-2 rounded-md border border-notion-line2 px-4 py-3">
              <SectionTitle>Current Plan</SectionTitle>
              {currentPlan ? (
                <div className="space-y-1.5">
                  <InfoRow label="Plan" value={currentPlan.title} />
                  <InfoRow label="Plan code" value={currentPlan.slug} />
                  <InfoRow label="Start date" value={fdt(currentPlan.start_date)} />
                  <div className="flex gap-3 text-sm">
                    <span className="w-32 shrink-0 text-notion-faint">Features</span>
                    <div className="min-w-0">{featureChips(currentPlan.features_json)}</div>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-notion-faint">No plan assigned yet. Assign one below.</p>
              )}
            </section>

            {/* 3 — Change Plan */}
            <section className="space-y-2">
              <div className="flex items-center justify-between">
                <SectionTitle>Change Plan</SectionTitle>
                {plansQuery.isFetching && <Spinner />}
              </div>
              {plansQuery.isLoading ? (
                <div className="flex justify-center py-4"><Spinner /></div>
              ) : plans.length === 0 ? (
                <p className="text-sm text-notion-faint">No plans available on the subscription server.</p>
              ) : (
                <div className="space-y-2">
                  {plans.map(p => {
                    const planId = String(p.id)
                    // The current plan is a ClientPlan snapshot whose slug carries a
                    // suffix (e.g. `kalnostic-standard-3`), so match the template plan
                    // by title (with a slug fallback) rather than by slug/id.
                    const isCurrent =
                      (!!currentPlan?.title && currentPlan.title === p.title) ||
                      (!!currentPlan?.slug && currentPlan.slug === p.slug)
                    return (
                      <div
                        key={planId}
                        className="flex items-start justify-between gap-3 rounded-md border border-notion-line2 px-3 py-2.5"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-medium text-notion-text">{p.title ?? p.slug ?? `Plan ${planId}`}</p>
                            {isCurrent && <Badge variant="success">Current</Badge>}
                          </div>
                          <p className="text-xs text-notion-faint">
                            {[
                              p.price != null ? `Price: ${p.currency ?? ''}${p.price}` : null,
                              p.discount_percentage != null && Number(p.discount_percentage) > 0
                                ? `Discount: ${p.discount_percentage}%`
                                : null,
                              p.total_price != null ? `Total: ${p.currency ?? ''}${p.total_price}` : null,
                            ]
                              .filter(Boolean)
                              .join(' · ') || '—'}
                          </p>
                          {featureChips(p.features_json)}
                        </div>
                        <Button
                          size="sm"
                          variant={isCurrent ? 'secondary' : 'primary'}
                          disabled={isCurrent || assignMutation.isPending}
                          loading={assigningId === planId}
                          onClick={() => assignMutation.mutate(planId)}
                        >
                          {isCurrent ? 'Current plan' : 'Assign plan'}
                        </Button>
                      </div>
                    )
                  })}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </Modal>
  )
}
