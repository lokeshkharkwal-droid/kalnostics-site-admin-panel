'use client'

import { useState } from 'react'
import { Badge, Card, DataTable, type Column } from '@/shared/ui'
import { StatCard } from '@/features/dashboard/components/StatCard'
import type {
  IBusinessReport,
  IBusinessReportBranch,
  IBusinessReportMonth,
  IBusinessReportPersonnel,
} from '../services/businesses.api'

/** SCREAMING_SNAKE → Title Case (COLLECTION_CENTER → "Collection Center"). */
function humanize(value: string): string {
  return value
    .toLowerCase()
    .split('_')
    .map(w => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ')
}

const money = (v: number) => `₹${(v ?? 0).toLocaleString('en-IN')}`
/** Render a nullable point-in-time cell as the number or an em-dash. */
const dash = (v: number | null | undefined) => (v == null ? '—' : String(v))

const BRANCH_STATUS_VARIANT: Record<string, 'success' | 'warning' | 'default'> = {
  ACTIVE: 'success',
  UNDER_MAINTENANCE: 'warning',
  INACTIVE: 'default',
}

/** A tiny inline icon used in the summary-card tint boxes. */
function Dot({ className }: { className: string }) {
  return <span className={`h-2.5 w-2.5 rounded-full ${className}`} />
}

/** The 4 top summary cards (all live, current snapshot). */
export function ReportSummaryCards({ summary }: { summary: IBusinessReport['summary'] }) {
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <StatCard label="Total Active Branches" value={summary.activeBranches} tint="bg-blue-50" icon={<Dot className="bg-blue-500" />} />
      <StatCard label="Active Profile Types" value={summary.activeProfileTypes} tint="bg-purple-50" icon={<Dot className="bg-purple-500" />} />
      <StatCard
        label="Registered Patients"
        value={summary.registeredPatients}
        sub={`${summary.activePatients} active`}
        tint="bg-green-50"
        icon={<Dot className="bg-green-500" />}
      />
      <StatCard label="Total Orders Generated" value={summary.totalOrders} tint="bg-amber-50" icon={<Dot className="bg-amber-500" />} />
    </div>
  )
}

/** Live Branches table. */
export function ReportBranchesTable({ branches }: { branches: IBusinessReportBranch[] }) {
  const columns: Column<IBusinessReportBranch>[] = [
    { id: 'sno', header: '#', width: 56, resizable: false, truncate: false, cell: (_b, i) => <span className="text-notion-faint">{i + 1}</span> },
    { header: 'Branch Name', width: 240, tooltip: b => b.name, cell: b => <span className="font-medium text-notion-text">{b.name}</span> },
    { header: 'Code', width: 120, cell: b => <span className="font-mono text-xs text-notion-faint">{b.code}</span> },
    { header: 'Branch Type', width: 170, truncate: false, cell: b => <span className="text-notion-sub">{humanize(b.branchType)}</span> },
    { header: 'City', width: 150, cell: b => <span className="text-notion-sub">{b.city ?? '—'}</span> },
    { header: 'Status', width: 140, truncate: false, cell: b => <Badge variant={BRANCH_STATUS_VARIANT[b.status] ?? 'default'}>{humanize(b.status)}</Badge> },
  ]
  return (
    <section className="space-y-3">
      <h2 className="text-sm font-semibold text-notion-text">Branches ({branches.length})</h2>
      <DataTable rows={branches} rowKey={b => b.code} columns={columns} emptyMessage="No active branches." />
    </section>
  )
}

/** Live Personnel table (per role; current snapshot). */
export function ReportPersonnelTable({ personnel }: { personnel: IBusinessReportPersonnel[] }) {
  const columns: Column<IBusinessReportPersonnel>[] = [
    { header: 'Profile / Role Type', width: 240, tooltip: p => p.roleName, cell: p => <span className="font-medium text-notion-text">{p.roleName}</span> },
    { header: 'Total Users', width: 140, align: 'right', cell: p => <span className="text-notion-text">{p.totalPersons}</span> },
    { header: 'Active', width: 120, align: 'right', cell: p => <span className="text-notion-sub">{p.active}</span> },
    { header: 'Inactive', width: 120, align: 'right', cell: p => <span className="text-notion-faint">{p.inactive}</span> },
  ]
  return (
    <section className="space-y-3">
      <h2 className="text-sm font-semibold text-notion-text">Personnel ({personnel.length} role types)</h2>
      <DataTable rows={personnel} rowKey={p => p.roleKey} columns={columns} emptyMessage="No personnel." />
      <p className="text-xs text-notion-faint">Active/Inactive reflects the current snapshot (no monthly history is stored).</p>
    </section>
  )
}

const MONTH_TABS = [
  { key: 'insight', label: 'Business Insight' },
  { key: 'branch', label: 'Branch Detail' },
  { key: 'user', label: 'User Detail' },
  { key: 'adapter', label: 'Adapter Details' },
  { key: 'notification', label: 'Notification Detail' },
] as const

const STORE_NOTE =
  'Month-wise values come from the local report store, populated when the Subscription service calls the usage-report API (daily + monthly). A month the service has not yet reported shows “—”.'

/** The tabbed month-wise tables. */
export function ReportMonthlyTables({ monthly }: { monthly: IBusinessReportMonth[] }) {
  const [tab, setTab] = useState<(typeof MONTH_TABS)[number]['key']>('insight')

  const insight: Column<IBusinessReportMonth>[] = [
    { header: 'Month', width: 120, truncate: false, cell: m => <span className="text-notion-text">{m.label}</span> },
    { header: 'Orders', width: 100, align: 'right', cell: m => m.orderCount },
    { header: 'Order Amount', width: 140, align: 'right', cell: m => <span className="text-notion-sub">{money(m.orderAmount)}</span> },
    { header: 'Discount', width: 130, align: 'right', cell: m => <span className="text-notion-sub">{money(m.discountAmount)}</span> },
    { header: 'Billed Amount', width: 140, align: 'right', cell: m => <span className="text-notion-text">{money(m.billedAmount)}</span> },
  ]
  const branch: Column<IBusinessReportMonth>[] = [
    { header: 'Month', width: 120, truncate: false, cell: m => m.label },
    { header: 'Total', width: 90, align: 'right', cell: m => dash(m.branchByType?.total ?? null) },
    { header: 'Diagnostic', width: 110, align: 'right', cell: m => dash(m.branchByType?.diagnostic) },
    { header: 'Radiology', width: 110, align: 'right', cell: m => dash(m.branchByType?.radiology) },
    { header: 'Collection', width: 110, align: 'right', cell: m => dash(m.branchByType?.collectionCenter) },
    { header: 'Inventory', width: 110, align: 'right', cell: m => dash(m.branchByType?.inventory) },
    { header: 'OPD', width: 80, align: 'right', cell: m => dash(m.branchByType?.opd) },
    { header: 'IPD', width: 80, align: 'right', cell: m => dash(m.branchByType?.ipd) },
  ]
  const user: Column<IBusinessReportMonth>[] = [
    { header: 'Month', width: 120, truncate: false, cell: m => m.label },
    { header: 'Total', width: 90, align: 'right', cell: m => dash(m.userByRole?.total ?? null) },
    { header: 'Web', width: 90, align: 'right', cell: m => dash(m.userByRole?.web) },
    { header: 'B2B', width: 90, align: 'right', cell: m => dash(m.userByRole?.webB2b) },
    { header: 'Sales', width: 90, align: 'right', cell: m => dash(m.userByRole?.sales) },
    { header: 'Phlebo', width: 90, align: 'right', cell: m => dash(m.userByRole?.phlebo) },
    { header: 'Doctor', width: 90, align: 'right', cell: m => dash(m.userByRole?.doctor) },
    { header: 'Assistant', width: 100, align: 'right', cell: m => dash(m.userByRole?.assistant) },
  ]
  const adapter: Column<IBusinessReportMonth>[] = [
    { header: 'Month', width: 120, truncate: false, cell: m => m.label },
    { header: 'Adapters Used', width: 150, align: 'right', cell: m => dash(m.adapters) },
    { header: 'Results Filled', width: 150, align: 'right', cell: m => <span className="text-notion-text">{m.resultsFilled}</span> },
  ]
  const notification: Column<IBusinessReportMonth>[] = [
    { header: 'Month', width: 120, truncate: false, cell: m => m.label },
    { header: 'WhatsApp', width: 120, align: 'right', cell: m => m.whatsapp },
    { header: 'Email', width: 120, align: 'right', cell: m => m.email },
    { header: 'SMS', width: 120, align: 'right', cell: m => m.sms },
  ]

  const cols: Record<string, Column<IBusinessReportMonth>[]> = {
    insight, branch, user, adapter, notification,
  }
  const showNote = tab === 'branch' || tab === 'user' || tab === 'adapter'

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap border-b border-notion-line">
        {MONTH_TABS.map(t => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
              tab === t.key
                ? 'border-notion-blue text-notion-blue'
                : 'border-transparent text-notion-sub hover:text-notion-text'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <DataTable
        rows={monthly}
        rowKey={m => m.period}
        columns={cols[tab]}
        emptyMessage="No activity recorded for this period."
      />
      {showNote && <p className="text-xs text-notion-faint">{STORE_NOTE}</p>}
    </section>
  )
}

/** Disabled Online Payment table — ready for future payment-gateway integration. */
export function ReportOnlinePayment() {
  const headers = [
    'Month', 'Successful', 'Failed', 'Refund', 'Success Amount', 'Refund Amount', 'EZ Commission', 'PG Commission',
  ]
  return (
    <section className="space-y-3">
      <h2 className="text-sm font-semibold text-notion-text">Online Payment Detail</h2>
      <Card>
        <table className="w-full text-sm opacity-50">
          <thead>
            <tr className="border-b border-notion-line text-left text-xs uppercase tracking-wide text-notion-faint">
              {headers.map(h => (
                <th key={h} className="px-3 py-2 font-medium">{h}</th>
              ))}
            </tr>
          </thead>
        </table>
        <div className="px-3 py-10 text-center text-sm text-notion-faint">
          Online Payment is not enabled — no payment gateway is integrated for this business yet.
        </div>
      </Card>
    </section>
  )
}
