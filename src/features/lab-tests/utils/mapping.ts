/* ═══════════════════════════════════════════════════════════════════════
   Lab Test mapping: rich UI `LabTest` (string-based) ⇄ backend DTO/entity
   (enums, integer prices, HH:mm times, nested children).

   SITE_ADMIN templates carry no classification / mandatory / settings refs, so
   none are sent here — the backend nulls them regardless.
   ═══════════════════════════════════════════════════════════════════════ */
import { flagLabelOf, flagValueOf } from './abnormalFlag'
import { emptyTest } from './constants'
import type { LabTest, ResultItem, SampleItem } from '../interfaces'
import type {
  AgeUnit, ApprovalWorkflow, ContainerType, DayOfWeek, LabTestEntity,
  LabTestReferenceRangeDto, LabTestReferenceValueDto, LabTestResultParamDto,
  LabTestSampleDto, LabTestWriteDto, ParameterType, ProcessMethod,
  ReferenceGender, RepeatIntervalUnit, ResultEntryMode, ResultGroupLayout,
  ResultRounding, ResultType, SamplePriority, TatUnit,
} from '@/entities/lab-test'

/* ─── FE → backend enum maps ─── */
const PROCESS_METHOD: Record<string, ProcessMethod> = { 'Single Step': 'SINGLE_STEP', 'Multi Step': 'MULTI_STEP' }
const APPROVAL_WORKFLOW: Record<string, ApprovalWorkflow> = {
  'Single Approval': 'SINGLE_APPROVAL', 'Dual Approval': 'DUAL_APPROVAL',
  'Auto Approve': 'AUTO_APPROVE', 'Pathologist Review': 'PATHOLOGIST_REVIEW',
}
const SAMPLE_PRIORITY: Record<string, SamplePriority> = { Routine: 'ROUTINE', Urgent: 'URGENT', STAT: 'STAT' }
const TAT_UNIT: Record<string, TatUnit> = { Minutes: 'MINUTES', Hours: 'HOURS', Days: 'DAYS' }
const DAY: Record<string, DayOfWeek> = { Mon: 'MONDAY', Tue: 'TUESDAY', Wed: 'WEDNESDAY', Thu: 'THURSDAY', Fri: 'FRIDAY', Sat: 'SATURDAY', Sun: 'SUNDAY' }
/* Every container the database knows (46), one-to-one so a value round-trips unchanged. Same list as the Business Admin form. */
const CONTAINER: Record<string, ContainerType> = {
  'EDTA Tube (Purple)': 'EDTA_TUBE_PURPLE_TOP',
  'Plain Tube (Red)': 'PLAIN_TUBE_RED_TOP',
  'SST (Yellow)': 'SST_TUBE_YELLOW_TOP',
  'Citrate Tube (Blue)': 'CITRATE_TUBE_BLUE_TOP',
  'Fluoride Tube (Grey)': 'FLUORIDE_TUBE_GREY_TOP',
  'Heparin Tube (Green)': 'HEPARIN_TUBE_GREEN_TOP',
  'Urine Container': 'URINE_CONTAINER',
  'Stool Container': 'STOOL_CONTAINER',
  Swab: 'SWAB',
  'Sterile Container': 'STERILE_CONTAINER',
  Other: 'OTHER',
  '24-Hour Urine Container (No Preservative)': 'URINE_24H_CONTAINER_NO_PRESERVATIVE',
  '24-Hour Urine Container with 50% Acetic Acid': 'URINE_24H_CONTAINER_ACETIC_ACID',
  '24-Hour Urine Container with 6M Hydrochloric Acid': 'URINE_24H_CONTAINER_HYDROCHLORIC_ACID',
  '24-Hour Urine Container with Boric Acid': 'URINE_24H_CONTAINER_BORIC_ACID',
  '24-Hour Urine Container with Diazolidinyl Urea (Germall)': 'URINE_24H_CONTAINER_DIAZOLIDINYL_UREA',
  '24-Hour Urine Container with Sodium Carbonate': 'URINE_24H_CONTAINER_SODIUM_CARBONATE',
  'Anaerobic Transport Vial': 'ANAEROBIC_TRANSPORT_VIAL',
  'Blood Culture Bottle (Aerobic)': 'BLOOD_CULTURE_BOTTLE_AEROBIC',
  'Blood Culture Bottle (Anaerobic)': 'BLOOD_CULTURE_BOTTLE_ANAEROBIC',
  'Blood Culture Bottle (Pediatric)': 'BLOOD_CULTURE_BOTTLE_PEDIATRIC',
  'Clean Paper Envelope / Packet': 'CLEAN_PAPER_ENVELOPE_PACKET',
  'Culture Plate / Broth Vial': 'CULTURE_PLATE_BROTH_VIAL',
  'Glass Slides with Fixative / Slide Jar': 'GLASS_SLIDES_WITH_FIXATIVE_SLIDE_JAR',
  'K2 / K3 EDTA Tube (Lavender Top)': 'K2_K3_EDTA_TUBE_LAVENDER_TOP',
  'Liquid-Based Cytology Vial': 'LIQUID_BASED_CYTOLOGY_VIAL',
  'Lithium Heparin Tube (Green Top)': 'LITHIUM_HEPARIN_TUBE_GREEN_TOP',
  'Plain / Clot Activator Tube (Red Top)': 'PLAIN_CLOT_ACTIVATOR_TUBE_RED_TOP',
  'PPT (Plasma Preparation Tube - Pearl White Top)': 'PPT_PLASMA_PREP_TUBE_PEARL_WHITE_TOP',
  'Royal Blue Trace Element Tube': 'ROYAL_BLUE_TRACE_ELEMENT_TUBE',
  'Serum Separator Tube / SST with Gel (Gold Top)': 'SST_TUBE_WITH_GEL_GOLD_TOP',
  'Sodium Citrate Tube 3.2% (Light Blue Top)': 'SODIUM_CITRATE_TUBE_32PCT_LIGHT_BLUE_TOP',
  'Sodium Citrate Tube 3.8% for ESR (Black Top)': 'SODIUM_CITRATE_TUBE_38PCT_ESR_BLACK_TOP',
  'Sodium Fluoride / Potassium Oxalate Tube (Grey Top)': 'SODIUM_FLUORIDE_OXALATE_TUBE_GREY_TOP',
  'Sodium Heparin Tube (Green Top)': 'SODIUM_HEPARIN_TUBE_GREEN_TOP',
  'Sterile Container with 10% Neutral Buffered Formalin': 'STERILE_CONTAINER_NEUTRAL_BUFFERED_FORMALIN',
  'Sterile Container with 2.5% Glutaraldehyde': 'STERILE_CONTAINER_GLUTARALDEHYDE',
  'Sterile Container with Cary-Blair Transport Medium': 'STERILE_CONTAINER_CARY_BLAIR_MEDIUM',
  "Sterile Container with Michel's / ZEUS Transport Medium": 'STERILE_CONTAINER_MICHELS_ZEUS_MEDIUM',
  'Sterile Container with Normal Saline / Fresh': 'STERILE_CONTAINER_NORMAL_SALINE_FRESH',
  'Sterile Dry Swab Container (No Preservative)': 'STERILE_DRY_SWAB_CONTAINER',
  'Sterile Universal Wide-Mouth Container': 'STERILE_UNIVERSAL_WIDE_MOUTH_CONTAINER',
  'Sweat Collection Device (Macroduct)': 'SWEAT_COLLECTION_DEVICE_MACRODUCT',
  'Swab Tube with Transport Medium (Amies / Stuart)': 'SWAB_TUBE_AMIES_STUART_MEDIUM',
  'Swab Tube with Viral Transport Medium (VTM)': 'SWAB_TUBE_VIRAL_TRANSPORT_MEDIUM',
  'Whatman 903 Filter Paper Card': 'WHATMAN_903_FILTER_PAPER_CARD',
}
const RESULT_TYPE: Record<string, ResultType> = { Quantitative: 'QUANTITATIVE', Qualitative: 'QUALITATIVE', 'Semi-quantitative': 'SEMI_QUANTITATIVE' }
const GROUP_LAYOUT: Record<string, ResultGroupLayout> = { 'Tabular Layout': 'TABULAR', 'Sequential Layout': 'SEQUENTIAL' }
const PARAM_TYPE: Record<string, ParameterType> = { Measured: 'MEASURED', Calculated: 'CALCULATED' }
const ENTRY_MODE: Record<string, ResultEntryMode> = { Manual: 'MANUAL', Instrument: 'AUTO', Both: 'AUTO' }
const ROUNDING: Record<string, ResultRounding> = {
  'No Rounding': 'NO_ROUNDING', '1 Decimal': 'ONE_DECIMAL', '2 Decimal': 'TWO_DECIMAL',
  '3 Decimal': 'THREE_DECIMAL', 'Whole Number': 'WHOLE_NUMBER', 'Nearest Integer': 'WHOLE_NUMBER',
}
const GENDER: Record<string, ReferenceGender> = { All: 'ALL', Male: 'MALE', Female: 'FEMALE' }
const AGE_UNIT: Record<string, AgeUnit> = { Days: 'DAYS', Months: 'MONTHS', Years: 'YEARS' }
const REPEAT_UNIT: Record<string, RepeatIntervalUnit> = { Hours: 'HOURS', Days: 'DAYS', Months: 'MONTHS', Years: 'YEARS' }

/* ─── helpers ─── */
function invert<T extends string>(map: Record<string, T>): Record<string, string> {
  const out: Record<string, string> = {}
  for (const [fe, be] of Object.entries(map)) if (!(be in out)) out[be] = fe
  return out
}
const PROCESS_METHOD_R = invert(PROCESS_METHOD), SAMPLE_PRIORITY_R = invert(SAMPLE_PRIORITY),
  TAT_UNIT_R = invert(TAT_UNIT), DAY_R = invert(DAY), CONTAINER_R = invert(CONTAINER),
  RESULT_TYPE_R = invert(RESULT_TYPE), PARAM_TYPE_R = invert(PARAM_TYPE), ENTRY_MODE_R = invert(ENTRY_MODE),
  ROUNDING_R = invert(ROUNDING), GENDER_R = invert(GENDER), AGE_UNIT_R = invert(AGE_UNIT),
  GROUP_LAYOUT_R = invert(GROUP_LAYOUT), REPEAT_UNIT_R = invert(REPEAT_UNIT),
  APPROVAL_WORKFLOW_R = invert(APPROVAL_WORKFLOW)

const numOrUndef = (s: string | number | null | undefined): number | undefined => {
  if (s === null || s === undefined || s === '') return undefined
  const n = Number(s)
  return Number.isFinite(n) ? n : undefined
}
const trimOrUndef = (s: string | undefined | null): string | undefined => {
  const t = (s ?? '').trim()
  return t ? t : undefined
}
/** Drop keys whose value is undefined (so we never send nulls for optional fields). */
function prune<T extends object>(obj: T): T {
  return Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined)) as T
}
const slugCode = (name: string) => name.replace(/[^a-z0-9]/gi, '').toUpperCase().slice(0, 16) || 'PARAM'

/* ═══════════════════════════════════════
   FE LabTest → backend write DTO
═══════════════════════════════════════ */
function sampleToDto(s: SampleItem): LabTestSampleDto {
  return prune({
    sampleType: trimOrUndef(s.sampleType),
    containerType: CONTAINER[s.containerType],
    sampleSize: trimOrUndef(s.sampleSize),
    collectionMethod: trimOrUndef(s.collectionMethod),
    numberOfSamples: s.numberOfSamples || undefined,
    stability: trimOrUndef(s.stability),
    transportTemperature: trimOrUndef(s.transportTemp),
    preservative: trimOrUndef(s.preservative),
    sampleHandlingInstructions: trimOrUndef(s.handlingInstructions),
    isFastingRequired: s.fastingRequired,
    isLightProtection: s.lightProtection,
    isDefault: s.isDefault,
  })
}

function resultToDto(r: ResultItem, t: LabTest, sortOrder: number): LabTestResultParamDto {
  // Each range/value carries its position in the WHOLE list (not just this parameter's rows), so the
  // order set by drag-to-reorder, even across parameters, comes back exactly (see `bySortOrder`).
  const ranges = t.referenceRanges
    .map((x, i) => ({ x, sortOrder: i + 1 }))
    .filter(({ x }) => x.parameter === r.parameterName)
    .map(({ x, sortOrder }): LabTestReferenceRangeDto => prune({
      sortOrder,
      method: trimOrUndef(x.method),
      unit: trimOrUndef(x.unit),
      gender: GENDER[x.gender],
      ageFrom: numOrUndef(x.ageFrom),
      ageFromUnit: AGE_UNIT[x.ageFromUnit],
      ageTo: numOrUndef(x.ageTo),
      ageToUnit: AGE_UNIT[x.ageToUnit],
      lowerLimit: numOrUndef(x.lowerLimit),
      upperLimit: numOrUndef(x.upperLimit),
      criticalMin: numOrUndef(x.criticalMin),
      criticalMax: numOrUndef(x.criticalMax),
      displayOfReferenceRange: trimOrUndef(x.displayRange),
    }))
  const values = t.referenceValues
    .map((x, i) => ({ x, sortOrder: i + 1 }))
    .filter(({ x }) => x.parameter === r.parameterName)
    .map(({ x, sortOrder }): LabTestReferenceValueDto | null => {
      const text = trimOrUndef(x.displayRange)
      if (!text) return null // backend requires a non-empty normalValueText
      return prune({
        sortOrder,
        method: trimOrUndef(x.method),
        gender: GENDER[x.gender],
        ageFrom: numOrUndef(x.ageFrom),
        ageFromUnit: AGE_UNIT[x.ageFromUnit],
        ageTo: numOrUndef(x.ageTo),
        ageToUnit: AGE_UNIT[x.ageToUnit],
        normalValueText: text,
        displayOfReferenceRange: text,
      }) as LabTestReferenceValueDto
    })
    .filter((v): v is LabTestReferenceValueDto => v !== null)

  return prune({
    groupName: trimOrUndef(r.groupName),
    groupLayout: GROUP_LAYOUT[r.groupLayout],
    parameterName: r.parameterName,
    parameterCode: trimOrUndef(r.parameterCode) ?? slugCode(r.parameterName),
    method: trimOrUndef(r.method),
    reportingUnit: trimOrUndef(r.reportingUnit),
    resultType: RESULT_TYPE[r.resultType] ?? 'QUANTITATIVE',
    parameterType: PARAM_TYPE[r.parameterType],
    resultEntryMode: ENTRY_MODE[r.resultEntryMode],
    calculationFormula: trimOrUndef(r.calculationFormula),
    resultRoundingType: ROUNDING[r.resultRounding],
    allowableUnits: trimOrUndef(r.allowableUnits),
    resultSuggestions: r.resultSuggestions?.length ? r.resultSuggestions : undefined,
    defaultValue: trimOrUndef(r.defaultValue),
    // Optional style: a blank label is sent as null (on update that CLEARS it); otherwise the enum value.
    abnormalFlagLogic: r.abnormalFlagLogic ? flagValueOf(r.abnormalFlagLogic) ?? null : null,
    decimalPlaces: r.decimalPlaces ?? undefined,
    criticalMin: numOrUndef(r.criticalValueMin),
    criticalMax: numOrUndef(r.criticalValueMax),
    reflexTests: r.reflexTests.length ? r.reflexTests.map(rt => ({ id: rt.id, name: rt.name })) : undefined,
    overallResultGroups: r.overallResultGroups.length ? r.overallResultGroups : undefined,
    notes: trimOrUndef(r.notes),
    isNabl: r.nabl,
    isCap: r.cap,
    sortOrder,
    referenceRanges: ranges.length ? ranges : undefined,
    referenceValues: values.length ? values : undefined,
  })
}

/** Build the create/update payload from a UI LabTest. */
export function toWriteDto(t: LabTest): LabTestWriteDto {
  const tags = t.clinicalTags.split(',').map(s => s.trim()).filter(Boolean)
  return prune({
    testName: t.testName.trim(),
    testDisplayName: trimOrUndef(t.testDisplay),
    testCode: t.testCode.trim(),
    aka: trimOrUndef(t.aka),
    processMethod: PROCESS_METHOD[t.processMethod],
    approvalWorkflow: APPROVAL_WORKFLOW[t.approvalWorkflow],
    icdCode: trimOrUndef(t.icdCode),
    loincCode: trimOrUndef(t.loincCode),
    clinicalTags: tags.length ? tags : undefined,
    samplePriorityType: SAMPLE_PRIORITY[t.samplePriorityType],
    isEnableCms: t.enable,
    allowProvisionalReport: t.allowProvisionalReport,
    priceMsrp: Math.round(t.priceMSRP) || undefined,
    priceMaximum: Math.round(t.priceMax) || undefined,
    priceMinimum: Math.round(t.priceMin) || undefined,
    priceOriginal: Math.round(t.priceOriginal) || undefined,
    franchisePrice: Math.round(t.franchisePrice) || undefined,
    emergencyPrice: Math.round(t.emergencyPrice) || undefined,
    discountCapPct: Math.round(t.discountCap) || undefined,
    isAllowPriceOverride: t.allowPriceOverride,
    isAllowDiscounts: t.isAllowDiscounts,
    tatMinValue: t.tatMin || undefined,
    tatMinUnit: TAT_UNIT[t.tatMinUnit],
    tatMaxValue: t.tatMax || undefined,
    tatMaxUnit: TAT_UNIT[t.tatMaxUnit],
    scheduleDays: t.scheduleDays.map(d => DAY[d]).filter(Boolean) as DayOfWeek[],
    scheduleFrom: trimOrUndef(t.scheduleTimeFrom),
    scheduleTo: trimOrUndef(t.scheduleTimeTo),
    processingTimeFrom: trimOrUndef(t.processingTimeFrom),
    processingTimeTo: trimOrUndef(t.processingTimeTo),
    procTimeMinValue: t.procTimeMin || undefined,
    procTimeMinUnit: TAT_UNIT[t.procTimeMinUnit],
    procTimeMaxValue: t.procTimeMax || undefined,
    procTimeMaxUnit: TAT_UNIT[t.procTimeMaxUnit],
    approvalTimeFrom: trimOrUndef(t.approvalTimeFrom),
    approvalTimeTo: trimOrUndef(t.approvalTimeTo),
    reportingTimeFrom: trimOrUndef(t.reportingTimeFrom),
    reportingTimeTo: trimOrUndef(t.reportingTimeTo),
    approvalDurationMinValue: t.approvalTimeMin || undefined,
    approvalDurationMinUnit: TAT_UNIT[t.approvalTimeMinUnit],
    approvalDurationMaxValue: t.approvalTimeMax || undefined,
    approvalDurationMaxUnit: TAT_UNIT[t.approvalTimeMaxUnit],
    isHideInOrderScreen: t.hideInOrderScreen,
    isPreferenceTest: t.preferredTest,
    isOutsource: t.outsource,
    isBillOnlyTest: t.billOnlyTest,
    isSampleFlow: t.sampleFlow,
    isRepeatIntervalRestriction: t.repeatIntervalRestriction,
    repeatIntervalValue: t.repeatIntervalRestriction ? numOrUndef(t.intervalDuration) : undefined,
    repeatIntervalUnit: t.repeatIntervalRestriction ? REPEAT_UNIT[t.intervalUnit] : undefined,
    isOverrideAllowed: t.repeatIntervalRestriction ? t.intervalOverrideAllowed : undefined,
    // Age Restriction — bounds only when on; off makes the server clear them.
    isAgeRestricted: t.ageRestriction,
    minAgeValue: t.ageRestriction ? numOrUndef(t.minAge) : undefined,
    minAgeUnit: t.ageRestriction ? AGE_UNIT[t.minAgeUnit] : undefined,
    maxAgeValue: t.ageRestriction ? numOrUndef(t.maxAge) : undefined,
    maxAgeUnit: t.ageRestriction ? AGE_UNIT[t.maxAgeUnit] : undefined,
    isActive: t.testStatus === 'Active',
    // A blank note is sent as null, never left out: the backend update only changes the fields it receives, so an
    // omitted note would keep its old text and could never be cleared.
    usefulFor: trimOrUndef(t.usefulFor) ?? null,
    interpretationOfResults: trimOrUndef(t.interpretation) ?? null,
    limitations: trimOrUndef(t.limitations) ?? null,
    remarks: trimOrUndef(t.remarks) ?? null,
    references: trimOrUndef(t.references) ?? null,
    samples: t.samples.length ? t.samples.map(sampleToDto) : undefined,
    resultParams: t.results.length ? t.results.map((r, i) => resultToDto(r, t, i + 1)) : undefined,
  })
}

/* ═══════════════════════════════════════
   backend entity → FE LabTest
═══════════════════════════════════════ */
/** Back into the saved list order (`sortOrder`, see `resultToDto`). The sort is stable, so rows that were
 *  never reordered (all 0) keep the order they arrive in: grouped by parameter, oldest first. */
const bySortOrder = <T extends { item: { sortOrder?: number } }>(a: T, b: T) =>
  (a.item.sortOrder ?? 0) - (b.item.sortOrder ?? 0)

export function fromEntity(e: LabTestEntity): LabTest {
  const base = emptyTest()
  const results: LabTest['results'] = (e.resultParams ?? []).map(p => ({
    id: p.id,
    groupName: p.groupName ?? '',
    groupLayout: p.groupLayout ? GROUP_LAYOUT_R[p.groupLayout] ?? 'Tabular Layout' : 'Tabular Layout',
    parameterName: p.parameterName,
    parameterCode: p.parameterCode,
    method: p.method ?? '',
    nabl: p.isNabl,
    cap: p.isCap,
    parameterType: PARAM_TYPE_R[p.parameterType] ?? 'Measured',
    resultEntryMode: ENTRY_MODE_R[p.resultEntryMode] ?? 'Manual',
    calculationFormula: p.calculationFormula ?? '',
    reportingUnit: p.reportingUnit ?? '',
    resultRounding: p.resultRoundingType ? ROUNDING_R[p.resultRoundingType] ?? '2 Decimal' : '2 Decimal',
    allowableUnits: p.allowableUnits ?? '',
    resultSuggestions: p.resultSuggestions ?? [],
    defaultValue: p.defaultValue ?? '',
    decimalPlaces: p.decimalPlaces,
    resultType: RESULT_TYPE_R[p.resultType] ?? 'Quantitative',
    abnormalFlagLogic: flagLabelOf(p.abnormalFlagLogic),
    reflexTests: (p.reflexTests ?? []).map(rt => ({ id: rt.id, name: rt.name })),
    overallResultGroups: p.overallResultGroups ?? [],
    criticalValueMin: p.criticalMin != null ? String(p.criticalMin) : '',
    criticalValueMax: p.criticalMax != null ? String(p.criticalMax) : '',
    notes: p.notes ?? '',
    isDefault: false,
  }))
  const referenceRanges: LabTest['referenceRanges'] = (e.resultParams ?? [])
    .flatMap(p => (p.referenceRanges ?? []).map(item => ({ p, item })))
    .sort(bySortOrder)
    .map(({ p, item: r }) => ({
      id: r.id,
      parameter: p.parameterName,
      method: r.method ?? '',
      unit: r.unit ?? '',
      gender: GENDER_R[r.gender] ?? 'All',
      ageFrom: String(r.ageFrom),
      ageFromUnit: AGE_UNIT_R[r.ageFromUnit] ?? 'Years',
      ageTo: String(r.ageTo),
      ageToUnit: AGE_UNIT_R[r.ageToUnit] ?? 'Years',
      lowerLimit: r.lowerLimit != null ? String(r.lowerLimit) : '',
      upperLimit: r.upperLimit != null ? String(r.upperLimit) : '',
      criticalMin: r.criticalMin != null ? String(r.criticalMin) : '',
      criticalMax: r.criticalMax != null ? String(r.criticalMax) : '',
      displayRange: r.displayOfReferenceRange ?? '',
      isDefault: false,
    }))
  const referenceValues: LabTest['referenceValues'] = (e.resultParams ?? [])
    .flatMap(p => (p.referenceValues ?? []).map(item => ({ p, item })))
    .sort(bySortOrder)
    .map(({ p, item: val }) => ({
      id: val.id,
      parameter: p.parameterName,
      method: val.method ?? '',
      gender: GENDER_R[val.gender] ?? 'All',
      ageFrom: String(val.ageFrom),
      ageFromUnit: AGE_UNIT_R[val.ageFromUnit] ?? 'Years',
      ageTo: String(val.ageTo),
      ageToUnit: AGE_UNIT_R[val.ageToUnit] ?? 'Years',
      displayRange: val.displayOfReferenceRange ?? val.normalValueText,
      isDefault: false,
    }))
  const samples: LabTest['samples'] = (e.samples ?? []).map(s => ({
    id: s.id,
    sampleName: '',
    sampleType: s.sampleType ?? '',
    containerType: s.containerType ? CONTAINER_R[s.containerType] ?? '' : '',
    sampleSize: s.sampleSize ?? '',
    collectionMethod: s.collectionMethod ?? '',
    fastingRequired: s.isFastingRequired,
    numberOfSamples: s.numberOfSamples,
    stability: s.stability ?? '',
    lightProtection: s.isLightProtection,
    preservative: s.preservative ?? '',
    transportTemp: s.transportTemperature ?? '',
    handlingInstructions: s.sampleHandlingInstructions ?? '',
    isDefault: s.isDefault,
  }))

  return {
    ...base,
    id: e.id,
    testName: e.testName,
    testDisplay: e.testDisplayName ?? '',
    testCode: e.testCode,
    aka: e.aka ?? '',
    processMethod: PROCESS_METHOD_R[e.processMethod] ?? 'Single Step',
    approvalWorkflow: e.approvalWorkflow ? APPROVAL_WORKFLOW_R[e.approvalWorkflow] ?? '' : '',
    icdCode: e.icdCode ?? '',
    loincCode: e.loincCode ?? '',
    clinicalTags: (e.clinicalTags ?? []).join(', '),
    samplePriorityType: SAMPLE_PRIORITY_R[e.samplePriorityType] ?? 'Routine',
    enable: e.isEnableCms,
    allowProvisionalReport: e.allowProvisionalReport ?? false,
    priceMSRP: e.priceMsrp,
    priceMax: e.priceMaximum,
    priceMin: e.priceMinimum,
    priceOriginal: e.priceOriginal,
    franchisePrice: e.franchisePrice,
    emergencyPrice: e.emergencyPrice,
    discountCap: e.discountCapPct,
    allowPriceOverride: e.isAllowPriceOverride,
    isAllowDiscounts: e.isAllowDiscounts,
    tatMin: e.tatMinValue ?? 0,
    tatMinUnit: e.tatMinUnit ? TAT_UNIT_R[e.tatMinUnit] ?? 'Hours' : 'Hours',
    tatMax: e.tatMaxValue ?? 0,
    tatMaxUnit: e.tatMaxUnit ? TAT_UNIT_R[e.tatMaxUnit] ?? 'Hours' : 'Hours',
    scheduleDays: (e.scheduleDays ?? []).map(d => DAY_R[d]).filter(Boolean),
    scheduleTimeFrom: e.scheduleFrom ?? '',
    scheduleTimeTo: e.scheduleTo ?? '',
    processingTimeFrom: e.processingTimeFrom ?? '',
    processingTimeTo: e.processingTimeTo ?? '',
    procTimeMin: e.procTimeMinValue ?? 0,
    procTimeMinUnit: e.procTimeMinUnit ? TAT_UNIT_R[e.procTimeMinUnit] ?? 'Hours' : 'Hours',
    procTimeMax: e.procTimeMaxValue ?? 0,
    procTimeMaxUnit: e.procTimeMaxUnit ? TAT_UNIT_R[e.procTimeMaxUnit] ?? 'Hours' : 'Hours',
    approvalTimeFrom: e.approvalTimeFrom ?? '',
    approvalTimeTo: e.approvalTimeTo ?? '',
    reportingTimeFrom: e.reportingTimeFrom ?? '',
    reportingTimeTo: e.reportingTimeTo ?? '',
    approvalTimeMin: e.approvalDurationMinValue ?? 0,
    approvalTimeMinUnit: e.approvalDurationMinUnit ? TAT_UNIT_R[e.approvalDurationMinUnit] ?? 'Hours' : 'Hours',
    approvalTimeMax: e.approvalDurationMaxValue ?? 0,
    approvalTimeMaxUnit: e.approvalDurationMaxUnit ? TAT_UNIT_R[e.approvalDurationMaxUnit] ?? 'Hours' : 'Hours',
    hideInOrderScreen: e.isHideInOrderScreen,
    preferredTest: e.isPreferenceTest,
    outsource: e.isOutsource,
    billOnlyTest: e.isBillOnlyTest,
    sampleFlow: e.isSampleFlow,
    repeatIntervalRestriction: e.isRepeatIntervalRestriction,
    intervalDuration: e.repeatIntervalValue != null ? String(e.repeatIntervalValue) : '',
    intervalUnit: e.repeatIntervalUnit ? REPEAT_UNIT_R[e.repeatIntervalUnit] ?? 'Hours' : 'Hours',
    intervalOverrideAllowed: e.isOverrideAllowed,
    ageRestriction: e.isAgeRestricted ?? false,
    minAge: e.minAgeValue != null ? String(e.minAgeValue) : '',
    minAgeUnit: e.minAgeUnit ? AGE_UNIT_R[e.minAgeUnit] ?? 'Years' : 'Years',
    maxAge: e.maxAgeValue != null ? String(e.maxAgeValue) : '',
    maxAgeUnit: e.maxAgeUnit ? AGE_UNIT_R[e.maxAgeUnit] ?? 'Years' : 'Years',
    testStatus: e.isActive ? 'Active' : 'Inactive',
    usefulFor: e.usefulFor ?? '',
    interpretation: e.interpretationOfResults ?? '',
    limitations: e.limitations ?? '',
    remarks: e.remarks ?? '',
    references: e.references ?? '',
    samples,
    results,
    referenceRanges,
    referenceValues,
  }
}
