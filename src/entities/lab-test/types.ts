/* ═══════════════════════════════════════════════════════════════════════
   Backend-facing Lab Test contract (mirrors kalnostics-new lab-test DTOs +
   Prisma model). The rich UI `LabTest` (string-based) is mapped to/from these
   shapes in features/lab-tests/utils/mapping.ts.

   In the Site Admin portal every lab test is a global SITE_ADMIN template:
   `tenantId`, `branchId`, `masterDataId` and the mandatory-test refs are NULL
   (the backend forces this — see SiteAdminLabTestController). Its Department /
   Category / Sub Category reference the SITE_ADMIN department / category /
   sub-category templates; the backend re-points them at the business's own rows
   when a business imports the test.
   ═══════════════════════════════════════════════════════════════════════ */

export type DataSource = 'TENANT' | 'SITE_ADMIN'
export type ProcessMethod = 'SINGLE_STEP' | 'MULTI_STEP'
export type SamplePriority = 'ROUTINE' | 'URGENT' | 'STAT'
export type TatUnit = 'MINUTES' | 'HOURS' | 'DAYS'
export type DayOfWeek =
  | 'MONDAY' | 'TUESDAY' | 'WEDNESDAY' | 'THURSDAY' | 'FRIDAY' | 'SATURDAY' | 'SUNDAY'
export type ContainerType =
  | 'EDTA_TUBE_PURPLE_TOP'
  | 'PLAIN_TUBE_RED_TOP'
  | 'SST_TUBE_YELLOW_TOP'
  | 'CITRATE_TUBE_BLUE_TOP'
  | 'FLUORIDE_TUBE_GREY_TOP'
  | 'HEPARIN_TUBE_GREEN_TOP'
  | 'URINE_CONTAINER'
  | 'STOOL_CONTAINER'
  | 'SWAB'
  | 'STERILE_CONTAINER'
  | 'OTHER'
  | 'URINE_24H_CONTAINER_NO_PRESERVATIVE'
  | 'URINE_24H_CONTAINER_ACETIC_ACID'
  | 'URINE_24H_CONTAINER_HYDROCHLORIC_ACID'
  | 'URINE_24H_CONTAINER_BORIC_ACID'
  | 'URINE_24H_CONTAINER_DIAZOLIDINYL_UREA'
  | 'URINE_24H_CONTAINER_SODIUM_CARBONATE'
  | 'ANAEROBIC_TRANSPORT_VIAL'
  | 'BLOOD_CULTURE_BOTTLE_AEROBIC'
  | 'BLOOD_CULTURE_BOTTLE_ANAEROBIC'
  | 'BLOOD_CULTURE_BOTTLE_PEDIATRIC'
  | 'CLEAN_PAPER_ENVELOPE_PACKET'
  | 'CULTURE_PLATE_BROTH_VIAL'
  | 'GLASS_SLIDES_WITH_FIXATIVE_SLIDE_JAR'
  | 'K2_K3_EDTA_TUBE_LAVENDER_TOP'
  | 'LIQUID_BASED_CYTOLOGY_VIAL'
  | 'LITHIUM_HEPARIN_TUBE_GREEN_TOP'
  | 'PLAIN_CLOT_ACTIVATOR_TUBE_RED_TOP'
  | 'PPT_PLASMA_PREP_TUBE_PEARL_WHITE_TOP'
  | 'ROYAL_BLUE_TRACE_ELEMENT_TUBE'
  | 'SST_TUBE_WITH_GEL_GOLD_TOP'
  | 'SODIUM_CITRATE_TUBE_32PCT_LIGHT_BLUE_TOP'
  | 'SODIUM_CITRATE_TUBE_38PCT_ESR_BLACK_TOP'
  | 'SODIUM_FLUORIDE_OXALATE_TUBE_GREY_TOP'
  | 'SODIUM_HEPARIN_TUBE_GREEN_TOP'
  | 'STERILE_CONTAINER_NEUTRAL_BUFFERED_FORMALIN'
  | 'STERILE_CONTAINER_GLUTARALDEHYDE'
  | 'STERILE_CONTAINER_CARY_BLAIR_MEDIUM'
  | 'STERILE_CONTAINER_MICHELS_ZEUS_MEDIUM'
  | 'STERILE_CONTAINER_NORMAL_SALINE_FRESH'
  | 'STERILE_DRY_SWAB_CONTAINER'
  | 'STERILE_UNIVERSAL_WIDE_MOUTH_CONTAINER'
  | 'SWEAT_COLLECTION_DEVICE_MACRODUCT'
  | 'SWAB_TUBE_AMIES_STUART_MEDIUM'
  | 'SWAB_TUBE_VIRAL_TRANSPORT_MEDIUM'
  | 'WHATMAN_903_FILTER_PAPER_CARD'
export type ResultType = 'QUANTITATIVE' | 'QUALITATIVE' | 'SEMI_QUANTITATIVE'
export type ResultGroupLayout = 'TABULAR' | 'SEQUENTIAL'
export type ParameterType = 'MEASURED' | 'CALCULATED'
export type ResultEntryMode = 'MANUAL' | 'AUTO'
export type ResultRounding =
  | 'NO_ROUNDING' | 'ONE_DECIMAL' | 'TWO_DECIMAL' | 'THREE_DECIMAL' | 'WHOLE_NUMBER'
export type ReferenceGender = 'ALL' | 'MALE' | 'FEMALE'
export type AgeUnit = 'DAYS' | 'MONTHS' | 'YEARS'
/** Abnormal Flag Logic v1.3 — a style of a result PARAMETER. The 7 `*_HIGH_LOW` styles need a Quantitative result type. */
export type AbnormalFlag =
  | 'RED_ONLY' | 'BOLD_ONLY' | 'ITALIC' | 'BOLD_AND_ITALIC' | 'BOLD_AND_RED' | 'ITALIC_AND_RED'
  | 'BOLD_ITALIC_AND_RED' | 'UNDERLINE' | 'COLOUR_HIGHLIGHT'
  | 'RED_HIGH_LOW' | 'BOLD_HIGH_LOW' | 'ITALIC_HIGH_LOW' | 'BOLD_AND_ITALIC_HIGH_LOW'
  | 'BOLD_AND_RED_HIGH_LOW' | 'ITALIC_AND_RED_HIGH_LOW' | 'BOLD_ITALIC_AND_RED_HIGH_LOW'
export type RepeatIntervalUnit = 'HOURS' | 'DAYS' | 'MONTHS' | 'YEARS'
export type ApprovalWorkflow =
  | 'SINGLE_APPROVAL' | 'DUAL_APPROVAL' | 'AUTO_APPROVE' | 'PATHOLOGIST_REVIEW'

export interface LabTestReferenceRangeDto {
  method?: string
  unit?: string
  gender?: ReferenceGender
  ageFrom?: number
  ageFromUnit?: AgeUnit
  ageTo?: number
  ageToUnit?: AgeUnit
  lowerLimit?: number
  upperLimit?: number
  criticalMin?: number
  criticalMax?: number
  displayOfReferenceRange?: string
  /** The Default range of its (method, unit, gender, age band) group: a group of 2+ ranges needs exactly one. */
  isDefault?: boolean
  /** Position in the test's whole Reference Range list (1-based), set by drag-to-reorder. */
  sortOrder?: number
}

export interface LabTestReferenceValueDto {
  method?: string
  gender?: ReferenceGender
  ageFrom?: number
  ageFromUnit?: AgeUnit
  ageTo?: number
  ageToUnit?: AgeUnit
  normalValueText: string
  displayOfReferenceRange?: string
  /** Position in the test's whole Reference Value list (1-based), set by drag-to-reorder. */
  sortOrder?: number
}

/** A reflex-test reference sent on write ({ id, name }); only `id` is persisted. */
export interface ReflexTestRefDto {
  id: string
  name: string
}

export interface LabTestResultParamDto {
  groupName?: string
  groupLayout?: ResultGroupLayout
  parameterName: string
  parameterCode: string
  method?: string
  reportingUnit?: string
  resultType: ResultType
  parameterType?: ParameterType
  resultEntryMode?: ResultEntryMode
  calculationFormula?: string
  resultRoundingType?: ResultRounding
  allowableUnits?: string
  /** Suggested values shown when entering this parameter's result (one per line in the UI). */
  resultSuggestions?: string[]
  /** Pre-filled value for this parameter's result — one of resultSuggestions or any custom text. */
  defaultValue?: string
  /** How an abnormal result is styled in the report. Optional: omitted/null = no style on create; on update omitted = unchanged, null = clear. */
  abnormalFlagLogic?: AbnormalFlag | null
  decimalPlaces?: number
  criticalMin?: number
  criticalMax?: number
  reflexTests?: ReflexTestRefDto[]
  /** Overall Result template group names this parameter is linked to (free-text). */
  overallResultGroups?: string[]
  notes?: string
  isNabl?: boolean
  isCap?: boolean
  sortOrder?: number
  referenceRanges?: LabTestReferenceRangeDto[]
  referenceValues?: LabTestReferenceValueDto[]
}

export interface LabTestSampleDto {
  /** Free text, max 100 characters (the picker offers the standard sample names). */
  sampleName?: string
  sampleType?: string
  containerType?: ContainerType
  sampleSize?: string
  collectionMethod?: string
  numberOfSamples?: number
  stability?: string
  transportTemperature?: string
  preservative?: string
  sampleHandlingInstructions?: string
  isFastingRequired?: boolean
  isLightProtection?: boolean
  isDefault?: boolean
}

/**
 * Create/update payload for a SITE_ADMIN template. Mandatory scopes and settings
 * refs are deliberately absent — the backend nulls them for templates, so the
 * Site Admin form never collects or sends them.
 */
export interface LabTestWriteDto {
  /* On update the backend changes only the fields it receives: `null` clears a nullable field, an omitted field
     keeps its old value. So the form sends `null` for a field the user emptied (see mapping.ts `toWriteDto`). */
  testName: string
  testDisplayName?: string | null
  testCode: string
  aka?: string | null
  /** SITE_ADMIN department / category / sub-category template ids (`null` clears on update). */
  departmentId?: string | null
  categoryId?: string | null
  subCategoryId?: string | null
  processMethod?: ProcessMethod
  approvalWorkflow?: ApprovalWorkflow | null
  icdCode?: string | null
  loincCode?: string | null
  clinicalTags?: string[]
  samplePriorityType?: SamplePriority
  isEnableCms?: boolean
  /** CR-04: a Provisional Report may be released for this test (default off; copied to tenants with the template) */
  allowProvisionalReport?: boolean
  priceMsrp?: number
  priceMaximum?: number
  priceMinimum?: number
  priceOriginal?: number
  franchisePrice?: number
  franchisePriceB2b?: number
  emergencyPrice?: number
  emergencyPriceB2b?: number
  discountCapPct?: number
  isAllowPriceOverride?: boolean
  isAllowDiscounts?: boolean
  isAllowPartialBilling?: boolean
  tatMinValue?: number | null
  tatMinUnit?: TatUnit | null
  tatMaxValue?: number | null
  tatMaxUnit?: TatUnit | null
  scheduleDays?: DayOfWeek[]
  scheduleFrom?: string | null
  scheduleTo?: string | null
  processingTimeFrom?: string | null
  processingTimeTo?: string | null
  procTimeMinValue?: number | null
  procTimeMinUnit?: TatUnit | null
  procTimeMaxValue?: number | null
  procTimeMaxUnit?: TatUnit | null
  approvalTimeFrom?: string | null
  approvalTimeTo?: string | null
  reportingTimeFrom?: string | null
  reportingTimeTo?: string | null
  approvalDurationMinValue?: number | null
  approvalDurationMinUnit?: TatUnit | null
  approvalDurationMaxValue?: number | null
  approvalDurationMaxUnit?: TatUnit | null
  isHideInOrderScreen?: boolean
  isPreferenceTest?: boolean
  isOutsource?: boolean
  isBillOnlyTest?: boolean
  isSampleFlow?: boolean
  isRepeatIntervalRestriction?: boolean
  repeatIntervalValue?: number | null
  repeatIntervalUnit?: RepeatIntervalUnit | null
  isOverrideAllowed?: boolean
  /** Age Restriction: when true all four bounds are required (min ≤ max); false = no age limit. */
  isAgeRestricted?: boolean
  minAgeValue?: number | null
  minAgeUnit?: AgeUnit | null
  maxAgeValue?: number | null
  maxAgeUnit?: AgeUnit | null
  isActive?: boolean
  /** Notes (rich-text HTML). `null` clears a note on update — an omitted field keeps the old text. */
  usefulFor?: string | null
  interpretationOfResults?: string | null
  limitations?: string | null
  remarks?: string | null
  references?: string | null
  samples?: LabTestSampleDto[]
  resultParams?: LabTestResultParamDto[]
}

/** Lab test scalar row as returned by the get-one endpoint (children present). */
export interface LabTestEntity {
  id: string
  tenantId: string | null
  branchId: string | null
  masterDataId: string | null
  source: DataSource
  testName: string
  testDisplayName: string | null
  testCode: string
  aka: string | null
  departmentId: string | null
  categoryId: string | null
  subCategoryId: string | null
  mandatoryDeptId: string | null
  mandatoryCatId: string | null
  mandatorySubcatId: string | null
  processMethod: ProcessMethod
  approvalWorkflow: ApprovalWorkflow | null
  icdCode: string | null
  loincCode: string | null
  clinicalTags: string[]
  samplePriorityType: SamplePriority
  isEnableCms: boolean
  /** CR-04: a Provisional Report may be released for this test (default off; copied to tenants with the template) */
  allowProvisionalReport: boolean
  priceMsrp: number
  priceMaximum: number
  priceMinimum: number
  priceOriginal: number
  franchisePrice: number
  franchisePriceB2b: number
  emergencyPrice: number
  emergencyPriceB2b: number
  discountCapPct: number
  isAllowPriceOverride: boolean
  isAllowDiscounts: boolean
  isAllowPartialBilling: boolean
  tatMinValue: number | null
  tatMinUnit: TatUnit | null
  tatMaxValue: number | null
  tatMaxUnit: TatUnit | null
  scheduleDays: DayOfWeek[]
  scheduleFrom: string | null
  scheduleTo: string | null
  processingTimeFrom: string | null
  processingTimeTo: string | null
  procTimeMinValue: number | null
  procTimeMinUnit: TatUnit | null
  procTimeMaxValue: number | null
  procTimeMaxUnit: TatUnit | null
  approvalTimeFrom: string | null
  approvalTimeTo: string | null
  reportingTimeFrom: string | null
  reportingTimeTo: string | null
  approvalDurationMinValue: number | null
  approvalDurationMinUnit: TatUnit | null
  approvalDurationMaxValue: number | null
  approvalDurationMaxUnit: TatUnit | null
  isHideInOrderScreen: boolean
  isPreferenceTest: boolean
  isOutsource: boolean
  isBillOnlyTest: boolean
  isSampleFlow: boolean
  isMandatoryTest: boolean
  isRepeatIntervalRestriction: boolean
  repeatIntervalValue: number | null
  repeatIntervalUnit: RepeatIntervalUnit | null
  isOverrideAllowed: boolean
  /** Age Restriction (bounds are null when off). Optional for older responses. */
  isAgeRestricted?: boolean
  minAgeValue?: number | null
  minAgeUnit?: AgeUnit | null
  maxAgeValue?: number | null
  maxAgeUnit?: AgeUnit | null
  isActive: boolean
  usefulFor: string | null
  interpretationOfResults: string | null
  limitations: string | null
  remarks: string | null
  references: string | null
  samples?: LabTestSampleEntity[]
  resultParams?: LabTestResultParamEntity[]
}

export interface LabTestSampleEntity {
  id: string
  /** The sample's name (free text, usually one of the standard sample names). */
  sampleName?: string | null
  sampleType: string | null
  containerType: ContainerType | null
  sampleSize: string | null
  collectionMethod: string | null
  numberOfSamples: number
  stability: string | null
  transportTemperature: string | null
  preservative: string | null
  sampleHandlingInstructions: string | null
  isFastingRequired: boolean
  isLightProtection: boolean
  isDefault: boolean
}

export interface LabTestResultParamEntity {
  id: string
  groupName: string | null
  groupLayout?: ResultGroupLayout | null
  parameterName: string
  parameterCode: string
  method: string | null
  reportingUnit: string | null
  resultType: ResultType
  parameterType: ParameterType
  resultEntryMode: ResultEntryMode
  calculationFormula: string | null
  resultRoundingType?: ResultRounding | null
  allowableUnits?: string | null
  resultSuggestions?: string[]
  defaultValue?: string | null
  /** The parameter's abnormal style (v1.3); null/absent = no style set. */
  abnormalFlagLogic?: AbnormalFlag | null
  overallResultGroups?: string[]
  decimalPlaces: number
  criticalMin: string | number | null
  criticalMax: string | number | null
  reflexTestIds?: string[]
  reflexTests?: ReflexTestRefDto[]
  notes: string | null
  isNabl: boolean
  isCap: boolean
  referenceRanges?: LabTestReferenceRangeEntity[]
  referenceValues?: LabTestReferenceValueEntity[]
}

export interface LabTestReferenceRangeEntity {
  id: string
  method: string | null
  unit?: string | null
  gender: ReferenceGender
  ageFrom: number
  ageFromUnit: AgeUnit
  ageTo: number
  ageToUnit: AgeUnit
  lowerLimit: string | number | null
  upperLimit: string | number | null
  criticalMin: string | number | null
  criticalMax: string | number | null
  displayOfReferenceRange: string | null
  /** The Default range of its (method, unit, gender, age band) group. */
  isDefault?: boolean
  /** Drag-to-reorder position (0 = never reordered). Absent on an older backend. */
  sortOrder?: number
}

export interface LabTestReferenceValueEntity {
  id: string
  method: string | null
  gender: ReferenceGender
  ageFrom: number
  ageFromUnit: AgeUnit
  ageTo: number
  ageToUnit: AgeUnit
  normalValueText: string
  displayOfReferenceRange: string | null
  /** See `LabTestReferenceRangeEntity.sortOrder`. */
  sortOrder?: number
}

/* ═══════════════════════════════════════════════════════════════════════
   Listing "views" — mirror the backend `?view=` projection rows. Each view
   returns a different column subset (and, for the child-centric views, nested
   arrays). The grid renders columns from these shapes directly. Version Control
   is intentionally excluded from the Site Admin UI.
   ═══════════════════════════════════════════════════════════════════════ */
export type LabTestListView =
  | 'DEFAULT'
  | 'BASIC_DETAILS'
  | 'PRICING'
  | 'TAT'
  | 'FLAGS'
  | 'SAMPLE'
  | 'RESULTS'
  | 'REFERENCE_RANGE'
  | 'REFERENCE_VALUE'
  | 'NOTES'
  | 'OVERVIEW'

export interface LabTestDefaultRow {
  id: string
  testName: string
  testCode: string
  departmentName: string | null
  priceMsrp: number
  tatMaxValue: number | null
  tatMaxUnit: TatUnit | null
  defaultSample: { sampleType: string | null; containerType: ContainerType | null } | null
  parametersCount: number
  isActive: boolean
}

export interface LabTestBasicDetailsRow {
  id: string
  testName: string
  testCode: string
  aka: string | null
  departmentName: string | null
  categoryName: string | null
  subCategoryName: string | null
  processMethod: ProcessMethod
  approvalWorkflowId: string | null
  isMandatoryTest: boolean
  samplePriorityType: SamplePriority
  icdCode: string | null
  loincCode: string | null
}

export interface LabTestPricingRow {
  id: string
  testName: string
  testCode: string
  priceMsrp: number
  priceMinimum: number
  priceMaximum: number
  priceOriginal: number
  franchisePrice: number
  franchisePriceB2b: number
  emergencyPrice: number
  emergencyPriceB2b: number
  discountCapPct: number
  isAllowPriceOverride: boolean
  isAllowDiscounts: boolean
  isAllowPartialBilling: boolean
}

export interface LabTestTatRow {
  id: string
  testName: string
  tatMinValue: number | null
  tatMinUnit: TatUnit | null
  tatMaxValue: number | null
  tatMaxUnit: TatUnit | null
  scheduleFrom: string | null
  scheduleTo: string | null
  procTimeMinValue: number | null
  procTimeMinUnit: TatUnit | null
  procTimeMaxValue: number | null
  procTimeMaxUnit: TatUnit | null
  approvalTimeFrom: string | null
  approvalTimeTo: string | null
}

export interface LabTestFlagsRow {
  id: string
  testName: string
  isHideInOrderScreen: boolean
  isEnableCms: boolean
  /** CR-04: a Provisional Report may be released for this test (default off; copied to tenants with the template) */
  allowProvisionalReport: boolean
  isPreferenceTest: boolean
  isActive: boolean
}

export interface LabTestSampleRow {
  id: string
  sampleNameId: string | null
  sampleType: string | null
  containerType: ContainerType | null
  sampleSize: string | null
  isFastingRequired: boolean
  transportTemperature: string | null
}

export interface LabTestSampleViewRow {
  id: string
  testName: string
  testCode: string
  departmentName: string | null
  isActive: boolean
  samples: LabTestSampleRow[]
}

export interface LabTestResultsParamRow {
  id: string
  parameterName: string
  method: string | null
  resultType: ResultType
  units: string | null
  abnormalFlagLogic?: AbnormalFlag | null
  isNabl: boolean
  isCap: boolean
}

export interface LabTestResultsRow {
  id: string
  testName: string
  testCode: string
  departmentName: string | null
  isActive: boolean
  resultParams: LabTestResultsParamRow[]
}

export interface LabTestRefRangeRow {
  id: string
  parameterName: string
  method: string | null
  gender: ReferenceGender
  ageFrom: number
  ageTo: number
  lowerLimit: string | number | null
  upperLimit: string | number | null
  displayOfReferenceRange: string | null
}

export interface LabTestReferenceRangeRow {
  id: string
  testName: string
  testCode: string
  referenceRanges: LabTestRefRangeRow[]
}

export interface LabTestRefValueRow {
  id: string
  parameterName: string
  method: string | null
  gender: ReferenceGender
  ageFrom: number
  ageTo: number
  displayValue: string
}

export interface LabTestReferenceValueRow {
  id: string
  testName: string
  testCode: string
  referenceValues: LabTestRefValueRow[]
}

export interface LabTestNotesRow {
  id: string
  testName: string
  usefulFor: string | null
  interpretationOfResults: string | null
  limitations: string | null
  remarks: string | null
  references: string | null
}

export interface LabTestOverviewRow {
  id: string
  testName: string
  testCode: string
  departmentName: string | null
  maxValue: number
  tatMaxValue: number | null
  tatMaxUnit: TatUnit | null
  samplesCount: number
  parametersCount: number
  isActive: boolean
}

/** Union of every per-view row shape returned by the listing endpoint. */
export type LabTestListRow =
  | LabTestDefaultRow
  | LabTestBasicDetailsRow
  | LabTestPricingRow
  | LabTestTatRow
  | LabTestFlagsRow
  | LabTestSampleViewRow
  | LabTestResultsRow
  | LabTestReferenceRangeRow
  | LabTestReferenceValueRow
  | LabTestNotesRow
  | LabTestOverviewRow
