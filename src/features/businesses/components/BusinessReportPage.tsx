'use client'

import { useParams, useRouter } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { AdminHeader } from '@/widgets/AdminHeader'
import { Button, Card, CardContent, PageLoader } from '@/shared/ui'
import { getTenant, getTenantBusinessReport } from '../services/businesses.api'
import {
  ReportBranchesTable,
  ReportMonthlyTables,
  ReportOnlinePayment,
  ReportPersonnelTable,
  ReportSummaryCards,
} from './BusinessReportSections'

/**
 * Per-business Usage Report page (a clone of the legacy EzHealthTrack
 * `reporting/admin/business` dashboard). Opened from the businesses list via
 * Actions → Report. Shows live summary cards + branches + personnel, month-wise
 * period metrics (live), month-wise point-in-time tables sourced from the
 * Subscription service's bills, and a disabled Online Payment section. One request
 * (`/siteadmin/tenants/:id/business-report`) powers every section.
 */
export function BusinessReportPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()

  const { data: tenant } = useQuery({
    queryKey: ['siteadmin', 'tenant', id],
    queryFn: () => getTenant(id),
    enabled: !!id,
  })

  const { data, isLoading, isError } = useQuery({
    queryKey: ['siteadmin', 'tenant-business-report', id],
    queryFn: () => getTenantBusinessReport(id),
    enabled: !!id,
  })

  return (
    // `scroll-smooth` makes anchor / programmatic scrolls on this long report glide
    // rather than jump.
    <div className="flex flex-col overflow-auto scroll-smooth">
      {/* Sticky so the Back button stays reachable no matter how far the report
          is scrolled (the header otherwise scrolls away with the content). */}
      <div className="sticky top-0 z-20">
        <AdminHeader
          title={tenant ? `${tenant.name} · Usage Report` : 'Usage Report'}
          subtitle="Business insights & subscription usage"
          actions={
            <Button variant="secondary" size="sm" onClick={() => router.push('/businesses')}>
              ← Back to Businesses
            </Button>
          }
        />
      </div>

      <main className="flex-1 space-y-8 p-6">
        {isLoading && <PageLoader />}

        {isError && (
          <Card>
            <CardContent className="py-16 text-center text-sm text-notion-faint">
              Could not load the report. The business may not be registered on the
              Subscription server, or the subscription integration is not configured.
            </CardContent>
          </Card>
        )}

        {data && (
          <>
            <ReportSummaryCards summary={data.summary} />

            <div className="grid grid-cols-1 gap-8 xl:grid-cols-2">
              <ReportBranchesTable branches={data.branches} />
              <ReportPersonnelTable personnel={data.personnel} />
            </div>

            <ReportMonthlyTables monthly={data.monthly} />

            <ReportOnlinePayment />

            {data.businessId == null && (
              <p className="text-xs text-notion-faint">
                This business has no subscription id yet — month-wise point-in-time
                data (Branch/User Detail) will appear once it is registered and billed.
              </p>
            )}
          </>
        )}
      </main>
    </div>
  )
}
