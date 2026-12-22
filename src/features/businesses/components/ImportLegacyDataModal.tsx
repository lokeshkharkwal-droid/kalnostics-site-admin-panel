'use client'

import { useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { Modal, Button, Input, Spinner } from '@/shared/ui'
import {
  startLegacyImport,
  getLegacyImportJob,
  type LegacyImportJob,
} from '../services/businesses.api'

const PHASE_LABEL: Record<LegacyImportJob['progress']['phase'], string> = {
  PREPARING: 'Preparing…',
  DEPARTMENTS: 'Importing departments…',
  TESTS: 'Importing lab tests…',
  DONE: 'Finishing…',
  FAILED: 'Failed',
}

/**
 * "Import from Legacy Data" modal (business detail page). Takes an EZ HealthTrack
 * legacy tenant id, starts a background import into this business, then polls the
 * job for live progress and shows a success summary / error. Closing while it runs
 * leaves the import going on the server.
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
  const failed = job?.status === 'FAILED' || job?.status === 'INTERRUPTED'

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

  return (
    <Modal
      title="Import from Legacy Data"
      size="md"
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
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm text-notion-text">
              <Spinner /> {PHASE_LABEL[p.phase]}
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-notion-line2">
              <div
                className="h-full rounded-full bg-blue-600 transition-all"
                style={{ width: `${pct}%` }}
              />
            </div>
            <p className="text-xs text-notion-sub">
              Departments {p.departmentsDone}/{p.departmentsTotal} · Tests{' '}
              {p.testsProcessed}/{p.testsTotal} · Created {p.created} · Skipped{' '}
              {p.skipped} · Errors {p.errors}
            </p>
          </div>
        )}

        {succeeded && job?.result && (
          <div className="space-y-2">
            <p className="rounded-md border border-green-200 bg-green-50 px-3 py-2 text-sm font-medium text-green-700">
              Import completed successfully.
            </p>
            <div className="space-y-1 rounded-md border border-notion-line2 px-3 py-2 text-sm text-notion-text">
              <div className="flex justify-between">
                <span>Departments created</span>
                <span>{job.result.departments.created}</span>
              </div>
              <div className="flex justify-between">
                <span>Departments reused</span>
                <span>{job.result.departments.reused}</span>
              </div>
              <div className="flex justify-between">
                <span>Lab tests imported</span>
                <span>{job.result.tests.created}</span>
              </div>
              <div className="flex justify-between">
                <span>Already imported (skipped)</span>
                <span>{job.result.tests.skippedExisting}</span>
              </div>
              {job.result.tests.errors > 0 && (
                <div className="flex justify-between text-red-600">
                  <span>Failed</span>
                  <span>{job.result.tests.errors}</span>
                </div>
              )}
            </div>
          </div>
        )}

        {failed && (
          <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
            {job?.error?.message ?? 'The import failed.'}
          </p>
        )}

        {error && (
          <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
            {error}
          </p>
        )}
      </div>
    </Modal>
  )
}
