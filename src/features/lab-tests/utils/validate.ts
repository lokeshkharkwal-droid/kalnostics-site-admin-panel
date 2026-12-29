import type { LabTest, ReferenceRangeItem } from '../interfaces'
import { validateAgeRestriction } from './ageRestriction'
import { ABNORMAL_FLAG_STYLES, allowsHighLow } from './abnormalFlag'
import { NOTE_MAX_LENGTH, noteTooLongText, validateAgeBounds, validateFormula, type FormulaParam } from '@/shared/utils'
import { RANGE_CONFLICT_MESSAGE, findDuplicateDefaults, findMissingDefaults, findRangeConflict, validateRangeBounds } from './referenceRangeOverlap'

/** The Notes fields, labelled as the form shows them. */
const NOTE_FIELDS: ReadonlyArray<{ key: 'usefulFor' | 'interpretation' | 'limitations' | 'remarks' | 'references'; label: string }> = [
  { key: 'usefulFor', label: 'Useful For' },
  { key: 'interpretation', label: 'Interpretation of Results' },
  { key: 'limitations', label: 'Limitations' },
  { key: 'remarks', label: 'Remarks' },
  { key: 'references', label: 'References' },
]

const num = (s: string): number | null => {
  const t = s.trim()
  if (t === '') return null
  const n = Number(t)
  return Number.isFinite(n) ? n : null
}

/**
 * Client-side validation mirroring the backend's lab-test invariants. Returns
 * the first human-readable error, or null when valid. The backend stays the
 * source of truth — this just catches the obvious cases before a round-trip.
 */
export function validateLabTest(t: LabTest): string | null {
  if (!t.testName.trim()) return 'Test Name is required'
  if (!t.testCode.trim()) return 'Test Code is required'

  // A lab test must carry at least one sample (the backend rejects it otherwise).
  if (t.samples.length === 0) return 'Add at least one sample before saving this test'

  // Price ladder: minimum ≤ maximum ≤ MSRP — the backend's rule (`assertCoreInvariants`), where a blank price is 0.
  if (t.priceMax > t.priceMSRP) return 'Price Maximum cannot exceed Price MSRP'
  if (t.priceMin > t.priceMax) return 'Price Minimum cannot exceed Price Maximum'

  // Repeat interval restriction needs a value + unit.
  if (t.repeatIntervalRestriction) {
    const v = num(t.intervalDuration)
    if (v === null || v <= 0) return 'Repeat Interval value is required when Repeat Interval Restriction is on'
    if (!t.intervalUnit) return 'Interval Unit is required when Repeat Interval Restriction is on'
  }

  // Age restriction: both bounds required when on, and min ≤ max (the backend
  // rejects otherwise — surface it before the request).
  const ageError = validateAgeRestriction(t)
  if (ageError) return ageError

  // Result parameters. Formulas are checked as the backend does (syntax, self-reference, unknown codes, cycles),
  // against every parameter of the test with its own formula, so a cycle across two parameters is caught too.
  const formulaParams: FormulaParam[] = t.results
    .filter(r => r.parameterCode.trim())
    .map(r => ({ code: r.parameterCode.trim(), isCalculated: !!r.calculationFormula.trim(), formula: r.calculationFormula.trim() || null }))
  for (const r of t.results) {
    if (!r.parameterName.trim()) return 'Every result parameter needs a Parameter Name'
    // Abnormal Flag Logic is optional: blank is valid for every result type; a non-blank label must be a known style.
    const style = r.abnormalFlagLogic ? ABNORMAL_FLAG_STYLES.find(f => f.label === r.abnormalFlagLogic) : undefined
    if (r.abnormalFlagLogic && !style) return `Parameter "${r.parameterName}": unknown Abnormal Flag Logic "${r.abnormalFlagLogic}"`
    if (style?.isHighLow && !allowsHighLow(r.resultType)) {
      return `Parameter "${r.parameterName}": "${style.label}" is only available for a Quantitative result type`
    }
    if (r.parameterType === 'Calculated' && !r.calculationFormula.trim()) {
      return `Calculated parameter "${r.parameterName}" needs a Calculation Formula`
    }
    const formulaError = validateFormula(r.calculationFormula, r.parameterCode.trim(), formulaParams)
    if (formulaError) return `Parameter "${r.parameterName}": ${formulaError}`
  }

  // Reference ranges: each row's own limits and age band, then no row conflicting with another.
  for (const [i, rr] of t.referenceRanges.entries()) {
    const rowError = validateReferenceRange(rr, t.referenceRanges)
    if (rowError) return `Reference range ${i + 1}${rr.parameter ? ` (${rr.parameter})` : ''}: ${rowError}`
  }
  // The Default rule (backend `assertAdapterDefaultsPresent`, applied to templates too): every
  // (parameter, method, unit, gender, age band) group of 2+ ranges carries exactly one Default.
  const missingDefaults = findMissingDefaults(t.referenceRanges)
  if (missingDefaults.length) return `Mark a Default range for: ${missingDefaults.join('; ')}`
  const duplicateDefaults = findDuplicateDefaults(t.referenceRanges)
  if (duplicateDefaults.length) return `Only one Default range is allowed for: ${duplicateDefaults.join('; ')}`

  // Reference values.
  for (const [i, rv] of t.referenceValues.entries()) {
    if (!rv.displayRange.trim()) return 'Every reference value needs a Display of Reference Value'
    const ageError = validateAgeBounds(rv)
    if (ageError) return `Reference value ${i + 1}${rv.parameter ? ` (${rv.parameter})` : ''}: ${ageError}`
  }

  // Notes: each is held to the shared length limit (the backend's `@RichTextNote` rule, same message).
  for (const { key, label } of NOTE_FIELDS) {
    const length = (t[key] ?? '').length
    if (length > NOTE_MAX_LENGTH) return noteTooLongText(label, length)
  }

  return null
}

/**
 * One reference range's own checks (the same rules the backend applies on save): Lower ≤ Upper,
 * Critical Min ≤ Lower, Critical Max ≥ Upper, a valid age band (compared on the calendar, so
 * '15 Days to 1 Year' is valid), and no duplicate / overlap with another range of the same parameter.
 * Used by "Save Range" and by the test's Save.
 *
 * @param rr  the range being checked
 * @param all every range of the test (the row itself is skipped by id)
 * @returns an error message, or null when the range is valid
 */
export function validateReferenceRange(rr: ReferenceRangeItem, all: ReferenceRangeItem[]): string | null {
  const lo = num(rr.lowerLimit), hi = num(rr.upperLimit)
  const cMin = num(rr.criticalMin), cMax = num(rr.criticalMax)
  if (lo !== null && hi !== null && lo > hi) return 'Lower Limit cannot exceed Upper Limit'
  if (cMin !== null && lo !== null && cMin > lo) return 'Critical Min cannot exceed Lower Limit'
  if (cMax !== null && hi !== null && cMax < hi) return 'Critical Max cannot be below Upper Limit'
  const boundsError = validateRangeBounds(rr)
  if (boundsError) return boundsError
  const conflict = findRangeConflict(rr, all, rr.id)
  return conflict ? RANGE_CONFLICT_MESSAGE[conflict] : null
}
