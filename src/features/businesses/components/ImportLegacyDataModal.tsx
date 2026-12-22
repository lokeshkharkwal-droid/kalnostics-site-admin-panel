'use client'

import { useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { Modal, Button, Input, Spinner } from '@/shared/ui'
import {
  startLegacyImport,
  getLegacyImportJob,
  type LegacyImportJob,
  type SkippedTestInfo,
  type FailedTestInfo,
} from '../services/businesses.api'

const cx = (...c: Array<string | false | undefined>) => c.filter(Boolean).join(' ')

const PHASE_LABEL: Record<LegacyImportJob['progress']['phase'], string> = {
  PREPARING: 'Preparing…',
  DEPARTMENTS: 'Importing departments…',
  TESTS: 'Importing lab tests…',
  DONE: 'Finishing…',
  FAILED: 'Failed',
}

// ── inline icons (no icon lib in this app) ───────────────────────────────────
type IconProps = { className?: string }
const Check = ({ className }: IconProps) => (
  <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden>
    <path d="M4.5 10.5l3.5 3.5 7.5-8" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)
const SkipFwd = ({ className }: IconProps) => (
  <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden>
    <path d="M4.5 5.5l6 4.5-6 4.5V5.5zM14 5v10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)
const Alert = ({ className }: IconProps) => (
  <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden>
    <path d="M10 7v4m0 3h.01M8.6 3.2L2.3 14a1.6 1.6 0 001.4 2.4h12.6A1.6 1.6 0 0017.7 14L11.4 3.2a1.6 1.6 0 00-2.8 0z" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

// ── a hero stat card (Imported / Skipped / Failed) ───────────────────────────
type Tone = 'green' | 'amber' | 'red'
const TONE: Record<Tone, { chip: string; value: string; card: string }> = {
  green: { chip: 'bg-green-100 text-green-700', value: 'text-green-700', card: 'border-green-200 bg-green-50/50' },
  amber: { chip: 'bg-amber-100 text-amber-700', value: 'text-amber-700', card: 'border-amber-200 bg-amber-50/50' },
  red: { chip: 'bg-red-100 text-red-600', value: 'text-red-600', card: 'border-red-200 bg-red-50/50' },
}

function StatCard({
  icon,
  label,
  value,
  tone,
  onShow,
}: {
  icon: React.ReactNode
  label: string
  value: number
  tone: Tone
  onShow?: () => void
}) {
  const active = value > 0
  const t = TONE[tone]
  return (
    <div
      className={cx(
        'flex flex-col gap-2 rounded-xl border p-3 transition-colors',
        active ? t.card : 'border-notion-line bg-notion-panel',
      )}
    >
      <span
        className={cx(
          'flex h-7 w-7 items-center justify-center rounded-full',
          active ? t.chip : 'bg-notion-line text-notion-faint',
        )}
      >
        <span className="h-4 w-4">{icon}</span>
      </span>
      <div>
        <div className={cx('text-2xl font-semibold leading-none tracking-tight', active ? t.value : 'text-notion-faint')}>
          {value.toLocaleString()}
        </div>
        <div className="mt-1 text-[11px] font-medium uppercase tracking-wide text-notion-faint">{label}</div>
      </div>
      {onShow && active ? (
        <button
          type="button"
          onClick={onShow}
          className="-mb-0.5 text-left text-xs font-medium text-notion-blue hover:text-notion-bluedk"
        >
          View tests →
        </button>
      ) : (
        <span className="h-4" aria-hidden />
      )}
    </div>
  )
}

/** A compact secondary-stat row: a label and one or more figure/caption pairs. */
function DetailRow({ label, figures }: { label: string; figures: Array<{ n: number; t: string }> }) {
  return (
    <div className="flex items-center justify-between px-3.5 py-2.5">
      <span className="text-sm text-notion-sub">{label}</span>
      <span className="flex items-center gap-4 text-sm">
        {figures.map((f) => (
          <span key={f.t} className="tabular-nums">
            <span className="font-semibold text-notion-text">{f.n.toLocaleString()}</span>{' '}
            <span className="text-notion-faint">{f.t}</span>
          </span>
        ))}
      </span>
    </div>
  )
}

/** A live stat chip shown during the import. */
function ProgressChip({ n, label }: { n: number; label: string }) {
  return (
    <div className="rounded-lg border border-notion-line bg-notion-panel px-2 py-1.5">
      <div className="text-base font-semibold leading-none tabular-nums text-notion-text">{n.toLocaleString()}</div>
      <div className="mt-1 text-[10px] font-medium uppercase tracking-wide text-notion-faint">{label}</div>
    </div>
  )
}

/** Secondary dialog listing skipped / failed tests (name + reason/error). */
function TestListDialog({
  title,
  tone,
  skipped,
  failed,
  onClose,
}: {
  title: string
  tone: Tone
  skipped?: SkippedTestInfo[]
  failed?: FailedTestInfo[]
  onClose: () => void
}) {
  const rows = skipped ?? failed ?? []
  const lastCol = failed ? 'Error' : 'Reason'
  return (
    <Modal
      title={title}
      size="lg"
      onClose={onClose}
      footer={
        <Button size="sm" onClick={onClose}>
          Close
        </Button>
      }
    >
      {rows.length === 0 ? (
        <p className="py-6 text-center text-sm text-notion-faint">No tests to show.</p>
      ) : (
        <div className="overflow-hidden rounded-xl border border-notion-line">
          <div className="max-h-[22rem] overflow-auto">
            <table className="w-full border-collapse text-sm">
              <thead className="sticky top-0 z-10 bg-notion-panel text-left text-[11px] uppercase tracking-wide text-notion-faint shadow-[inset_0_-1px_0_theme(colors.notion.line)]">
                <tr>
                  <th className="w-24 px-3.5 py-2.5 font-medium">Legacy&nbsp;ID</th>
                  <th className="px-3.5 py-2.5 font-medium">Test name</th>
                  <th className="px-3.5 py-2.5 font-medium">{lastCol}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((t) => (
                  <tr key={t.legacyId} className="border-t border-notion-line transition-colors hover:bg-notion-hover">
                    <td className="px-3.5 py-2 font-mono text-xs text-notion-faint">{t.legacyId}</td>
                    <td className="px-3.5 py-2 font-medium text-notion-text">{t.name}</td>
                    <td className={cx('px-3.5 py-2', failed ? 'text-red-600' : 'text-notion-sub')}>
                      {skipped ? (t as SkippedTestInfo).reason : (t as FailedTestInfo).error}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </Modal>
  )
}

/**
 * "Import from Legacy Data" modal (business detail page). Takes an EZ HealthTrack
 * legacy tenant id, starts a background import into this business, then polls the
 * job for live progress and shows a summary with separate Imported / Skipped /
 * Failed counts (each list viewable in a dialog) plus reference-range stats.
 * Closing while it runs leaves the import going on the server.
 */
export function ImportLegacyDataModal({
  tenantId,
  onClose,
}: {
  tenantId: string
  onClose: () => void
}) {
  const [legacyId, setLegacyId] = useState('')
  const [jobId, setJobId] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [detail, setDetail] = useState<'skipped' | 'failed' | null>(null)

  const startMutation = useMutation({
    mutationFn: (id: number) => startLegacyImport(tenantId, id),
    onSuccess: (job) => {
      setJobId(job.id)
      setError('')
    },
    onError: (err: any) => {
      const msg =
        err?.response?.data?.error?.message ??
        err?.response?.data?.message ??
        'Failed to start the import'
      setError(Array.isArray(msg) ? msg[0] : msg)
    },
  })

  const jobQuery = useQuery({
    queryKey: ['siteadmin', 'legacy-import-job', tenantId, jobId],
    queryFn: () => getLegacyImportJob(tenantId, jobId as string),
    enabled: !!jobId,
    refetchInterval: (query) =>
      query.state.data?.status === 'RUNNING' ? 1500 : false,
  })

  const job = jobQuery.data
  const started = !!jobId
  const running = startMutation.isPending || job?.status === 'RUNNING'
  const succeeded = job?.status === 'SUCCEEDED'
  const failedJob = job?.status === 'FAILED' || job?.status === 'INTERRUPTED'

  function handleImport() {
    setError('')
    const n = Number(legacyId.trim())
    if (!legacyId.trim() || !Number.isInteger(n) || n < 1) {
      setError('Enter a valid EZ HealthTrack legacy tenant id (a positive number).')
      return
    }
    startMutation.mutate(n)
  }

  const p = job?.progress
  const pct =
    p && p.testsTotal > 0
      ? Math.round((p.testsProcessed / p.testsTotal) * 100)
      : p?.phase === 'DEPARTMENTS'
        ? 5
        : 0

  const result = job?.result
  const hasFailures = (result?.tests.failed ?? 0) > 0

  return (
    <Modal
      title="Import from Legacy Data"
      size={started ? 'lg' : 'md'}
      onClose={onClose}
      footer={
        !started ? (
          <>
            <Button variant="secondary" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button size="sm" loading={startMutation.isPending} onClick={handleImport}>
              Import
            </Button>
          </>
        ) : running ? (
          <Button variant="secondary" size="sm" onClick={onClose}>
            Close (runs in background)
          </Button>
        ) : (
          <Button size="sm" onClick={onClose}>
            Close
          </Button>
        )
      }
    >
      <div className="space-y-4">
        {!started && (
          <>
            <p className="text-sm text-notion-sub">
              Import all lab tests and their departments from an EZ HealthTrack
              business into this business.
            </p>
            <Input
              label="EZ HealthTrack Legacy Tenant ID"
              type="number"
              min={1}
              value={legacyId}
              placeholder="e.g. 423"
              onChange={(e) => setLegacyId(e.target.value)}
            />
          </>
        )}

        {started && running && p && (
          <div className="space-y-3.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5 text-sm font-medium text-notion-text">
                <Spinner /> {PHASE_LABEL[p.phase]}
              </div>
              <span className="text-sm font-semibold tabular-nums text-notion-sub">{pct}%</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-notion-line2">
              <div
                className="h-full rounded-full bg-notion-blue transition-all duration-500"
                style={{ width: `${pct}%` }}
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <ProgressChip n={p.imported} label="Imported" />
              <ProgressChip n={p.skipped} label="Skipped" />
              <ProgressChip n={p.failed} label="Failed" />
            </div>
            <p className="text-xs text-notion-faint">
              Departments {p.departmentsDone}/{p.departmentsTotal} · Tests{' '}
              {p.testsProcessed}/{p.testsTotal}
            </p>
          </div>
        )}

        {succeeded && result && (
          <div className="space-y-4">
            {/* Completion header */}
            <div
              className={cx(
                'flex items-center gap-3 rounded-xl border p-3',
                hasFailures ? 'border-amber-200 bg-amber-50/60' : 'border-green-200 bg-green-50/60',
              )}
            >
              <span
                className={cx(
                  'flex h-9 w-9 shrink-0 items-center justify-center rounded-full',
                  hasFailures ? 'bg-amber-100 text-amber-700' : 'bg-green-100 text-green-700',
                )}
              >
                <span className="h-5 w-5">{hasFailures ? <Alert /> : <Check />}</span>
              </span>
              <div className="min-w-0">
                <p className={cx('text-sm font-semibold', hasFailures ? 'text-amber-800' : 'text-green-800')}>
                  {hasFailures ? 'Import finished with issues' : 'Import complete'}
                </p>
                <p className="text-xs text-notion-sub">
                  From legacy tenant #{job?.legacyTenantId} · {result.tests.total.toLocaleString()} tests processed
                </p>
              </div>
            </div>

            {/* Hero counts */}
            <div className="grid grid-cols-3 gap-2.5">
              <StatCard icon={<Check />} label="Imported" value={result.tests.imported} tone="green" />
              <StatCard
                icon={<SkipFwd />}
                label="Skipped"
                value={result.tests.skipped}
                tone="amber"
                onShow={() => setDetail('skipped')}
              />
              <StatCard
                icon={<Alert />}
                label="Failed"
                value={result.tests.failed}
                tone="red"
                onShow={() => setDetail('failed')}
              />
            </div>

            {/* Secondary stats */}
            <div className="divide-y divide-notion-line rounded-xl border border-notion-line">
              <DetailRow
                label="Departments"
                figures={[
                  { n: result.departments.created, t: 'created' },
                  { n: result.departments.reused, t: 'reused' },
                ]}
              />
              <DetailRow
                label="Reference ranges"
                figures={[
                  { n: result.referenceRanges.migrated, t: 'migrated' },
                  { n: result.referenceRanges.skipped, t: 'skipped' },
                ]}
              />
            </div>
          </div>
        )}

        {failedJob && (
          <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50/60 p-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-red-100 text-red-600">
              <span className="h-5 w-5">
                <Alert />
              </span>
            </span>
            <div>
              <p className="text-sm font-semibold text-red-700">Import failed</p>
              <p className="text-xs text-red-600">{job?.error?.message ?? 'The import failed.'}</p>
            </div>
          </div>
        )}

        {error && (
          <p className="rounded-xl border border-red-200 bg-red-50/60 px-3 py-2 text-sm text-red-600">
            {error}
          </p>
        )}
      </div>

      {detail === 'skipped' && result && (
        <TestListDialog
          title={`Skipped tests · ${result.skippedTests.length.toLocaleString()}`}
          tone="amber"
          skipped={result.skippedTests}
          onClose={() => setDetail(null)}
        />
      )}
      {detail === 'failed' && result && (
        <TestListDialog
          title={`Failed tests · ${result.failedTests.length.toLocaleString()}`}
          tone="red"
          failed={result.failedTests}
          onClose={() => setDetail(null)}
        />
      )}
    </Modal>
  )
}
