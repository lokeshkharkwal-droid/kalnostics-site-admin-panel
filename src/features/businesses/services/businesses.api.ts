import { api } from '@/shared/services/api'
import type {
  Tenant,
  TenantDetail,
  TenantConfiguration,
  TenantSetting,
  BusinessAdmin,
} from '@/entities/tenant'
import type {
  ICreateTenantForm,
  ICreateTenantResult,
  IResetCredentials,
  ITenantBranch,
  ITenantBranchListParams,
  ITenantBranchListResult,
  ITenantListParams,
  ITenantListResult,
} from '../interfaces'

/**
 * List tenants with server-side search + status filter + pagination.
 * The API interceptor hoists pagination into `res.meta`. Backend returns
 * subscriptionStatus as an UPPERCASE Prisma enum, normalised to lowercase here.
 */
export async function listTenants(params: ITenantListParams): Promise<ITenantListResult> {
  const query: Record<string, string | number> = { page: params.page, limit: params.limit }
  if (params.search?.trim()) query.search = params.search.trim()
  if (params.status) query.status = params.status

  const res = await api.get<Tenant[]>('/api/v1/siteadmin/tenants', { params: query })
  const meta = (res as { meta?: { total?: number; totalPages?: number } }).meta ?? {}
  const rows = (res.data as Tenant[]).map(t => ({
    ...t,
    subscriptionStatus: t.subscriptionStatus.toLowerCase(),
  }))
  return { rows, total: meta.total ?? rows.length, totalPages: meta.totalPages ?? 1 }
}

/** Create a tenant + its business-admin account. The business contact phone
 *  keeps its country code; the admin's login mobile is the plain 10-digit
 *  national number (mirrors the business phone) and the password is chosen by
 *  the SiteAdmin. Maps the location SelectOptions down to their ids. */
export async function createTenant(form: ICreateTenantForm): Promise<ICreateTenantResult> {
  const trimOrUndef = (v: string) => (v.trim() ? v.trim() : undefined)
  const payload = {
    name: form.name.trim(),
    email: trimOrUndef(form.email),
    phone: form.phone.trim() ? form.phoneCountryCode + form.phone.trim() : undefined,
    shortName: trimOrUndef(form.shortName),
    addressLine: trimOrUndef(form.addressLine),
    pincode: trimOrUndef(form.pincode),
    countryId: form.country?.id,
    stateId: form.state?.id,
    cityId: form.city?.id,
    areaId: form.area?.id,
    logoUrl: trimOrUndef(form.logoUrl),
    photoUrl: trimOrUndef(form.photoUrl),
    settings: { timezone: form.timezone, currency: form.currency },
    adminFirstName: form.adminFirstName.trim(),
    adminMiddleName: trimOrUndef(form.adminMiddleName),
    adminLastName: trimOrUndef(form.adminLastName),
    // Login mobile mirrors the business phone's national number (no country code).
    adminPhone: form.phone.trim(),
    adminEmail: trimOrUndef(form.adminEmail),
    adminPassword: form.adminPassword,
  }
  const res = await api.post('/api/v1/siteadmin/tenants', payload, { successMessage: 'Business created' })
  return res.data as ICreateTenantResult
}

/** Fetch a single tenant's full detail (subscriptionStatus normalised to lowercase). */
export async function getTenant(id: string): Promise<TenantDetail> {
  const res = await api.get<TenantDetail>(`/api/v1/siteadmin/tenants/${id}`)
  const t = res.data as TenantDetail
  return { ...t, subscriptionStatus: t.subscriptionStatus.toLowerCase() } as TenantDetail
}

/** Patch a tenant's editable fields + settings. */
export async function updateTenant(id: string, body: Record<string, unknown>): Promise<TenantDetail> {
  const res = await api.patch(`/api/v1/siteadmin/tenants/${id}`, body, { successMessage: 'Changes saved' })
  return res.data as TenantDetail
}

// ── Import from Legacy Data (EzHealthTrack → Kalnostics) ─────────────────────
export type LegacyImportStatus = 'RUNNING' | 'SUCCEEDED' | 'FAILED' | 'INTERRUPTED'

export interface LegacyImportProgress {
  phase: 'PREPARING' | 'DEPARTMENTS' | 'TESTS' | 'DONE' | 'FAILED'
  departmentsTotal: number
  departmentsDone: number
  testsTotal: number
  testsProcessed: number
  imported: number
  skipped: number
  failed: number
}

/** A test intentionally NOT imported, with why (for the "Show Test" dialog). */
export interface SkippedTestInfo {
  legacyId: number
  name: string
  reason: string
}

/** A test that genuinely failed to import, with the error reason. */
export interface FailedTestInfo {
  legacyId: number
  name: string
  error: string
}

export interface LegacyImportSummary {
  departments: { created: number; reused: number }
  tests: {
    total: number
    imported: number
    skipped: number
    failed: number
    skippedExisting: number
    skippedRadiology: number
    skippedPanel: number
  }
  referenceRanges: { migrated: number; skipped: number }
  skippedTests: SkippedTestInfo[]
  failedTests: FailedTestInfo[]
}

export interface LegacyImportJob {
  id: string
  targetTenantId: string
  legacyTenantId: number
  status: LegacyImportStatus
  progress: LegacyImportProgress
  result: LegacyImportSummary | null
  error: { code?: string; message?: string } | null
  startedAt: string
  finishedAt: string | null
}

/** Start an EzHealthTrack → Kalnostics import of `legacyTenantId` into business
 *  `id`. Returns the created job (RUNNING) to poll. Toasts are suppressed — the
 *  modal shows progress/outcome itself. */
export async function startLegacyImport(id: string, legacyTenantId: number): Promise<LegacyImportJob> {
  const res = await api.post(
    `/api/v1/siteadmin/tenants/${id}/legacy-import`,
    { legacyTenantId },
    { skipSuccessToast: true, skipErrorToast: true },
  )
  return res.data as LegacyImportJob
}

/** Poll an import job's status + progress + result/error. */
export async function getLegacyImportJob(id: string, jobId: string): Promise<LegacyImportJob> {
  const res = await api.get<LegacyImportJob>(`/api/v1/siteadmin/tenants/${id}/legacy-import/${jobId}`)
  return res.data as LegacyImportJob
}

/** Suspend a business — sets its subscription status to SUSPENDED. */
export async function suspendTenant(id: string): Promise<TenantDetail> {
  const res = await api.patch(`/api/v1/siteadmin/tenants/${id}/suspend`, undefined, {
    successMessage: 'Business suspended',
  })
  return res.data as TenantDetail
}

/** Reactivate a suspended business — sets its subscription status to ACTIVE. */
export async function reactivateTenant(id: string): Promise<TenantDetail> {
  const res = await api.patch(`/api/v1/siteadmin/tenants/${id}/reactivate`, undefined, {
    successMessage: 'Business reactivated',
  })
  return res.data as TenantDetail
}

/** Fetch the business-admin account attached to a tenant (null if none). */
export async function getTenantAdmin(id: string): Promise<BusinessAdmin | null> {
  const res = await api.get<BusinessAdmin | null>(`/api/v1/siteadmin/tenants/${id}/admin`)
  return res.data as BusinessAdmin | null
}

/** List a tenant's branches (paginated) for the business summary view. */
export async function listTenantBranches(
  id: string,
  params: ITenantBranchListParams,
): Promise<ITenantBranchListResult> {
  const query: Record<string, string | number> = { page: params.page, limit: params.limit }
  if (params.search?.trim()) query.search = params.search.trim()

  const res = await api.get<ITenantBranch[]>(`/api/v1/siteadmin/tenants/${id}/branches`, { params: query })
  const meta = (res as { meta?: { total?: number; totalPages?: number } }).meta ?? {}
  const rows = res.data as ITenantBranch[]
  return { rows, total: meta.total ?? rows.length, totalPages: meta.totalPages ?? 1 }
}

/** Fetch a tenant's Business Configuration (defaults created on first access). */
export async function getTenantConfiguration(id: string): Promise<TenantConfiguration> {
  const res = await api.get<TenantConfiguration>(`/api/v1/siteadmin/tenants/${id}/configuration`)
  return res.data as TenantConfiguration
}

/** Update (upsert) a tenant's Business Configuration. */
export async function updateTenantConfiguration(
  id: string,
  body: Record<string, unknown>,
): Promise<TenantConfiguration> {
  const res = await api.put(`/api/v1/siteadmin/tenants/${id}/configuration`, body, {
    successMessage: 'Configuration saved',
  })
  return res.data as TenantConfiguration
}

/** Fetch a tenant's Business Settings (defaults created on first access). */
export async function getTenantSettings(id: string): Promise<TenantSetting> {
  const res = await api.get<TenantSetting>(`/api/v1/siteadmin/tenants/${id}/settings`)
  return res.data as TenantSetting
}

/** Update (upsert) a tenant's Business Settings. */
export async function updateTenantSettings(
  id: string,
  body: Record<string, unknown>,
): Promise<TenantSetting> {
  const res = await api.put(`/api/v1/siteadmin/tenants/${id}/settings`, body, {
    successMessage: 'Settings saved',
  })
  return res.data as TenantSetting
}

/** Reset the business-admin password, returning the new one-time credentials. */
export async function resetTenantAdminPassword(id: string): Promise<IResetCredentials> {
  const res = await api.post<IResetCredentials>(
    `/api/v1/siteadmin/tenants/${id}/admin/reset-password`,
    undefined,
    { successMessage: 'Password reset' },
  )
  return res.data
}

/** Set the business-admin password to a SiteAdmin-chosen value (non-temp). */
export async function setTenantAdminPassword(id: string, adminPassword: string): Promise<{ adminPhone: string }> {
  const res = await api.put<{ adminPhone: string }>(
    `/api/v1/siteadmin/tenants/${id}/admin/password`,
    { adminPassword },
    { successMessage: 'Password updated' },
  )
  return res.data
}

/** Outcome of registering one tenant with the Exchange server. */
export interface IExchangeRegistration {
  tenantId: string
  exchangeTenantId: number | null
  status: 'registered' | 'already_registered'
  exchangeClientId: string | null
}

/** Aggregate outcome of the bulk Exchange registration. */
export interface IExchangeBulkRegistration {
  registered: number
  failed: number
  failures: Array<{ tenantId: string; error: string }>
}

/** Register ONE tenant as a client on the Exchange server (idempotent). */
export async function registerTenantWithExchange(id: string): Promise<IExchangeRegistration> {
  const res = await api.post<IExchangeRegistration>(
    `/api/v1/siteadmin/tenants/${id}/register-exchange`,
    undefined,
    { successMessage: 'Registered with Exchange' },
  )
  return res.data
}

/** Register ALL not-yet-registered tenants with the Exchange server (idempotent). */
export async function registerAllWithExchange(): Promise<IExchangeBulkRegistration> {
  const res = await api.post<IExchangeBulkRegistration>(
    '/api/v1/siteadmin/tenants/register-exchange',
    undefined,
    { successMessage: 'Exchange registration run complete' },
  )
  return res.data
}

/** Fetch a tenant's current Exchange client record (null if none). */
export async function getTenantExchangeStatus(id: string): Promise<Record<string, unknown> | null> {
  const res = await api.get<Record<string, unknown> | null>(
    `/api/v1/siteadmin/tenants/${id}/exchange-status`,
  )
  return res.data ?? null
}

/** Fetch a tenant's Exchange usage/message counts (shape defined by the Exchange). */
export async function getTenantExchangeUsage(id: string): Promise<unknown> {
  const res = await api.get<unknown>(`/api/v1/siteadmin/tenants/${id}/exchange-usage`)
  return res.data ?? null
}

/** One feature row inside a plan's / current-plan's `features_json`. */
export interface IPlanFeature {
  feature: string
  unit_price?: number | string
  unit_quota?: number | string
  free_quota?: number | string
  unit_type?: string
  note?: string
}

/** A subscription plan returned by the external Subscription server. */
export interface ISubscriptionPlan {
  id: string | number
  title?: string
  slug?: string
  price?: string | number
  discount_percentage?: string | number
  total_price?: string | number
  currency?: string
  features_json?: IPlanFeature[]
}

/** The business's current plan (a `ClientPlan` snapshot embedded on the client record). */
export interface ISubscriptionCurrentPlan {
  title?: string
  slug?: string
  start_date?: string | null
  end_date?: string | null
  features_json?: IPlanFeature[]
}

/**
 * The subscription client record (`/clients/show`) for a registered business —
 * the business details the Subscription server holds plus its current plan.
 */
export interface ISubscriptionClientRecord {
  id?: string | number
  name?: string
  code?: string
  address?: string
  address_2?: string
  city?: string
  country?: string
  postcode?: string
  contact_person?: string
  contact_email?: string
  contact_phone?: string
  pan_number?: string
  gst_number?: string
  gst_state?: string
  business_id?: number
  status?: string | number
  plan?: ISubscriptionCurrentPlan | false | null
  [key: string]: unknown
}

/** Register ONE tenant as a client on the Subscription server (idempotent).
 *  Returns the created/current client record. */
export async function registerTenantWithSubscription(id: string): Promise<Record<string, unknown>> {
  const res = await api.post<Record<string, unknown>>(
    `/api/v1/siteadmin/tenants/${id}/register-subscription`,
    undefined,
    { successMessage: 'Registered with Subscription server' },
  )
  return res.data
}

/** Fetch a tenant's current Subscription client record (null if not registered). */
export async function getTenantSubscriptionStatus(id: string): Promise<ISubscriptionClientRecord | null> {
  const res = await api.get<ISubscriptionClientRecord | null>(
    `/api/v1/siteadmin/tenants/${id}/subscription-status`,
  )
  return res.data ?? null
}

/** Fetch the active plans a tenant can be assigned. */
export async function getTenantSubscriptionPlans(id: string): Promise<ISubscriptionPlan[]> {
  const res = await api.get<ISubscriptionPlan[]>(`/api/v1/siteadmin/tenants/${id}/subscription-plans`)
  return (res.data as ISubscriptionPlan[]) ?? []
}

/** Assign / change a tenant's subscription plan. */
export async function changeTenantSubscriptionPlan(
  id: string,
  planId: string,
): Promise<Record<string, unknown>> {
  const res = await api.post<Record<string, unknown>>(
    `/api/v1/siteadmin/tenants/${id}/change-subscription-plan`,
    { planId },
    { successMessage: 'Plan updated' },
  )
  return res.data
}

/** One per-feature usage line item on a subscription bill. */
export interface ISubscriptionBillProduct {
  feature_code?: string
  quantity?: number
  free_quantity?: number
  unit_price?: number
  total_price?: number
  description?: string
}

/** One subscription bill (a billing period) with its per-feature usage breakdown. */
export interface ISubscriptionBill {
  id?: string | number
  bill_period?: string
  reference_number?: string
  bill_status?: string
  payment_status?: string
  total_price?: string | number
  total_tax?: string | number
  products?: ISubscriptionBillProduct[]
}

/** The SiteAdmin per-business usage report (what the Subscription service acquired). */
export interface ISubscriptionUsageReport {
  businessId: number
  bills: ISubscriptionBill[]
}

/**
 * Fetch a tenant's subscription usage report — the monthly bills the Subscription
 * service holds for this business, each with its per-feature usage line items.
 */
export async function getTenantSubscriptionReport(
  id: string,
): Promise<ISubscriptionUsageReport> {
  const res = await api.get<ISubscriptionUsageReport>(
    `/api/v1/siteadmin/tenants/${id}/subscription-report`,
  )
  return (res.data as ISubscriptionUsageReport) ?? { businessId: 0, bills: [] }
}

/** The full per-business usage report (EzHealthTrack dashboard clone). */
export interface IBusinessReportSummary {
  activeBranches: number
  activeProfileTypes: number
  registeredPatients: number
  activePatients: number
  totalOrders: number
}
export interface IBusinessReportBranch {
  name: string
  code: string
  branchType: string
  city: string | null
  status: string
}
export interface IBusinessReportPersonnel {
  roleKey: string
  roleName: string
  totalPersons: number
  active: number
  inactive: number
}
export interface IMonthlyBranchByType {
  total: number
  opd: number | null
  ipd: number | null
  diagnostic: number | null
  radiology: number | null
  collectionCenter: number | null
  inventory: number | null
}
export interface IMonthlyUserByRole {
  total: number
  web: number | null
  webB2b: number | null
  sales: number | null
  phlebo: number | null
  doctor: number | null
  assistant: number | null
}
export interface IBusinessReportMonth {
  period: string
  label: string
  source: 'stored' | 'empty'
  orderCount: number
  orderAmount: number
  discountAmount: number
  billedAmount: number
  sms: number
  email: number
  whatsapp: number
  adapters: number | null
  resultsFilled: number
  branchByType: IMonthlyBranchByType | null
  userByRole: IMonthlyUserByRole | null
}
export interface IBusinessReport {
  tenantId: string
  businessId: number | null
  generatedAt: string
  summary: IBusinessReportSummary
  branches: IBusinessReportBranch[]
  personnel: IBusinessReportPersonnel[]
  monthly: IBusinessReportMonth[]
  gaps: string[]
}

/** Fetch the full business usage report (cards + branches + personnel + month-wise tables). */
export async function getTenantBusinessReport(
  id: string,
  months = 12,
): Promise<IBusinessReport> {
  const res = await api.get<IBusinessReport>(
    `/api/v1/siteadmin/tenants/${id}/business-report`,
    { params: { months } },
  )
  return res.data as IBusinessReport
}
