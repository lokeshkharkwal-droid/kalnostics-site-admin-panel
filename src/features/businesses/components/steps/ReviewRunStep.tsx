'use client'

import { Spinner } from '@/shared/ui'
import type {
  ICreateTenantForm,
  IRegisterToggles,
  IRunResults,
  IRunStepKey,
  IRunStatus,
} from '../../interfaces'

interface Props {
  form: ICreateTenantForm
  toggles: IRegisterToggles
  results: IRunResults
  hasRun: boolean
}

const STEP_LABELS: Record<IRunStepKey, string> = {
  create: 'Create business',
  exchange: 'Register on Exchange server',
}

const STEP_ORDER: IRunStepKey[] = ['create', 'exchange']

function StatusIcon({ status }: { status: IRunStatus }) {
  if (status === 'running') return <Spinner />
  if (status === 'success') return <span className="text-green-600">✓</span>
  if (status === 'failed') return <span className="text-red-600">✗</span>
  if (status === 'skipped') return <span className="text-notion-faint">—</span>
  return <span className="text-notion-line2">○</span>
}

/** Wizard step 4 — review the entered details, run the registration, see results. */
export function ReviewRunStep({ form, toggles, results, hasRun }: Props) {
  return (
    <div className="space-y-5">
      {/* Summary */}
      <div className="rounded-md border border-notion-line2 px-4 py-3 text-sm">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-notion-sub">Review</p>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-1">
          <dt className="text-notion-faint">Business</dt>
          <dd className="text-notion-text">{form.name || '—'}</dd>
          <dt className="text-notion-faint">Email / Phone</dt>
          <dd className="text-notion-text">
            {[form.email, form.phone].filter(Boolean).join(' / ') || '—'}
          </dd>
          <dt className="text-notion-faint">Admin</dt>
          <dd className="text-notion-text">
            {[form.adminFirstName, form.adminLastName].filter(Boolean).join(' ') || '—'}
          </dd>
          <dt className="text-notion-faint">Register on</dt>
          <dd className="text-notion-text">{toggles.registerExchange ? 'Exchange' : 'None'}</dd>
        </dl>
      </div>

      {/* Per-step results */}
      {hasRun && (
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-notion-sub">Progress</p>
          {STEP_ORDER.map(key => {
            const step = results[key]
            return (
              <div key={key} className="flex items-center justify-between gap-3 rounded-md border border-notion-line2 px-3 py-2 text-sm">
                <span className="text-notion-text">{STEP_LABELS[key]}</span>
                <span className="flex items-center gap-2 text-right">
                  {step.message && (
                    <span className={step.status === 'failed' ? 'text-red-600' : 'text-notion-faint'}>
                      {step.message}
                    </span>
                  )}
                  <StatusIcon status={step.status} />
                </span>
              </div>
            )
          })}
        </div>
      )}

      {/* Subscription registration is deliberately NOT part of this flow — it is
          done manually later via Actions → Subscription. */}
      <p className="rounded-md border border-notion-line2 bg-notion-bg px-3 py-2 text-xs text-notion-faint">
        This business will <span className="font-medium text-notion-sub">not</span> be registered on the
        Subscription server now. Register it later via Actions → Subscription on the businesses list.
      </p>
    </div>
  )
}
