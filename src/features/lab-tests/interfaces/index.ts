import type { LabTestListRow, LabTestListView } from '@/entities/lab-test'

/* ═══════════════════════════════════════
   Rich UI Lab Test model (string-based).
   The form edits this shape; it is mapped to/from the backend DTO/entity in
   ../utils/mapping.ts. Department / Category / Sub Category reference the
   SITE_ADMIN catalogue templates (as in the Business Admin form). Only genuinely
   tenant-scoped fields (Mandatory Test / Report Template / PDF / Image /
   Group & Icon Settings / Lab Adapter scope / Version Control) are deliberately
   omitted — they reference per-tenant data that doesn't exist on a SITE_ADMIN
   global template. Non-tenant configuration (Approval Workflow, interval
   override, approval-duration / reporting windows, result suggestions / default
   value / overall-result groups, reference-range unit) is kept identical to the
   Business Admin "Create Lab Test" form so imported templates carry full config.
═══════════════════════════════════════ */

export interface SampleItem {
  id: string
  sampleName: string
  sampleType: string
  containerType: string
  sampleSize: string
  collectionMethod: string
  fastingRequired: boolean
  numberOfSamples: number
  stability: string
  lightProtection: boolean
  preservative: string
  transportTemp: string
  handlingInstructions: string
  isDefault: boolean
}

export interface ResultItem {
  id: string
  groupName: string
  groupLayout: string
  parameterName: string
  /** Backend-required machine code for the parameter (e.g. "HGB"). */
  parameterCode: string
  method: string
  nabl: boolean
  cap: boolean
  parameterType: string
  resultEntryMode: string
  calculationFormula: string
  reportingUnit: string
  resultRounding: string
  allowableUnits?: string
  /** Suggested values shown when entering this parameter's result (one per line in the UI). */
  resultSuggestions?: string[]
  /** Pre-filled value for this parameter's result — one of resultSuggestions or any custom text. */
  defaultValue?: string
  decimalPlaces: number
  resultType: string
  /** Abnormal Flag Logic — optional style label ('' = not set; see utils/abnormalFlag.ts); High Low styles need resultType Quantitative. */
  abnormalFlagLogic: string
  /** Reflex tests reference existing lab tests by id; name is for display. */
  reflexTests: { id: string; name: string }[]
  /** Overall Result template group names this parameter is linked to (free-text). */
  overallResultGroups: string[]
  criticalValueMin: string
  criticalValueMax: string
  notes: string
  isDefault: boolean
}

export interface ReferenceRangeItem {
  id: string
  /** The parameter's display name (kept in step with the result row; see `@/shared/utils/parameter-link`). */
  parameter: string
  /** The result row's id: the link that survives a rename (an item without one falls back to the name). */
  parameterId?: string
  method: string
  unit: string
  gender: string
  ageFrom: string
  ageFromUnit: string
  ageTo: string
  ageToUnit: string
  lowerLimit: string
  upperLimit: string
  criticalMin: string
  criticalMax: string
  displayRange: string
  isDefault: boolean
}

export interface ReferenceValueItem {
  id: string
  /** See `ReferenceRangeItem.parameter`. */
  parameter: string
  /** See `ReferenceRangeItem.parameterId`. */
  parameterId?: string
  method: string
  gender: string
  ageFrom: string
  ageFromUnit: string
  ageTo: string
  ageToUnit: string
  displayRange: string
  isDefault: boolean
}

export interface LabTest {
  id: string
  testName: string
  testDisplay: string
  testCode: string
  aka: string
  // Classification — SITE_ADMIN template ids ('' = none) plus their display
  // names (names are resolved on Edit; the read endpoint returns only ids).
  departmentId: string
  department: string
  categoryId: string
  category: string
  subCategoryId: string
  subCategory: string
  processMethod: string
  approvalWorkflow: string
  hideInOrderScreen: boolean
  clinicalTags: string
  icdCode: string
  loincCode: string
  samplePriorityType: string
  enable: boolean
  allowProvisionalReport: boolean
  repeatIntervalRestriction: boolean
  intervalDuration: string
  intervalUnit: string
  intervalOverrideAllowed: boolean
  // Age Restriction (Basic Details) — strings while editing, like intervalDuration.
  // Off = no age limit; on = the test may only be ordered for a patient whose
  // age lies inside minAge..maxAge (units "Days" | "Months" | "Years").
  ageRestriction: boolean
  minAge: string
  minAgeUnit: string
  maxAge: string
  maxAgeUnit: string
  // Pricing
  priceMSRP: number
  priceMax: number
  priceMin: number
  priceOriginal: number
  /** Franchisee / Emergency Price – Walk-in; the B2B half is stored separately. */
  franchisePrice: number
  franchisePriceB2b: number
  emergencyPrice: number
  emergencyPriceB2b: number
  allowPriceOverride: boolean
  allowPartialBilling: boolean
  discountCap: number
  // TAT
  tatMin: number
  tatMinUnit: string
  tatMax: number
  tatMaxUnit: string
  scheduleDays: string[]
  scheduleTimeFrom: string
  scheduleTimeTo: string
  processingTimeFrom: string
  processingTimeTo: string
  approvalTimeFrom: string
  approvalTimeTo: string
  reportingTimeFrom: string
  reportingTimeTo: string
  procTimeMin: number
  procTimeMinUnit: string
  procTimeMax: number
  procTimeMaxUnit: string
  // Approval duration — value + unit (maps to backend approvalDuration*Value/Unit)
  approvalTimeMin: number
  approvalTimeMinUnit: string
  approvalTimeMax: number
  approvalTimeMaxUnit: string
  // Flags
  billOnlyTest: boolean
  isAllowDiscounts: boolean
  outsource: boolean
  preferredTest: boolean
  sampleFlow: boolean
  testStatus: string
  // Sub-sections
  samples: SampleItem[]
  results: ResultItem[]
  referenceRanges: ReferenceRangeItem[]
  referenceValues: ReferenceValueItem[]
  // Notes
  usefulFor: string
  interpretation: string
  limitations: string
  remarks: string
  references: string
}

/** The Age Restriction fields of a lab test form (Basic Details). */
export type AgeRestrictionValue = Pick<LabTest, 'ageRestriction' | 'minAge' | 'minAgeUnit' | 'maxAge' | 'maxAgeUnit'>

/* ─── List query / result ─── */
export type StatusFilter = '' | 'ACTIVE' | 'INACTIVE'

export interface ListLabTestsParams {
  page?: number
  limit?: number
  search?: string
  status?: StatusFilter
  view?: LabTestListView
}

export interface ListLabTestsResult {
  rows: LabTestListRow[]
  total: number
  totalPages: number
  /** The view the returned rows were projected for (drives the grid columns). */
  view: LabTestListView
}
