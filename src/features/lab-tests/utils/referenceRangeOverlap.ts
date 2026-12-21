import type { ReferenceRangeItem } from '../interfaces'
import { ageBoundsOfForm, ageRangeKey, classifyAgeOverlap, validateAgeBounds } from '@/shared/utils/age-bounds'
import { normalizeUnit } from '@/shared/utils/unit-normalize'
import { parameterKey, sameParameter } from '@/shared/utils/parameter-link'

/* ══════════════════════════════════════════
   REFERENCE RANGE RULES: own age bounds, overlap / duplicate between rows, and the Default rule.
   Ported from the business FE (kaltros-fe `MasterData/utils/referenceRangeOverlap.ts`) and kept to the
   backend's `assertRange` / `assertNoRangeOverlap` / `assertAdapterDefaultsPresent` (lab-test.service.ts),
   which run on SITE_ADMIN templates too. A template has no analyzer, so the backend's
   "analyzer" part of every key is always "none" here and is left out.
══════════════════════════════════════════ */

/** Whether two Gender applicabilities can apply to the same person ('All' overlaps 'Male' and 'Female'). */
function gendersOverlap(a: string, b: string): boolean {
  if (a === 'All' || b === 'All') return true
  return a === b
}

export type RangeConflict = 'duplicate' | 'overlap'

/** A limit as comparable text: blank = none, a number to the 4 decimals the database stores ('10' = '10.0'). */
function limitKey(v: string | undefined): string {
  const t = (v ?? '').trim()
  if (t === '') return ''
  const n = Number(t)
  return Number.isFinite(n) ? n.toFixed(4) : t
}

/** Whether two ranges carry the same Lower AND Upper limit (an empty limit equals an empty limit). */
function sameLimits(a: ReferenceRangeItem, b: ReferenceRangeItem): boolean {
  return limitKey(a.lowerLimit) === limitKey(b.lowerLimit) && limitKey(a.upperLimit) === limitKey(b.upperLimit)
}

/** Trimmed text of a free-text field: the form sends Method / Unit trimmed, so 'M1 ' and 'M1' are the same. */
const trimmed = (s: string | undefined): string => (s ?? '').trim()

/**
 * A range's own Age From / Age To bounds, compared on the calendar (both ends inclusive, 'To' covers its whole
 * unit): '15 Days to 1 Year' is valid, '1 Year to 11 Months' is not. Returns an error message or null.
 */
export function validateRangeBounds(candidate: ReferenceRangeItem): string | null {
  return validateAgeBounds(candidate)
}

/**
 * Check a range against the test's other ranges of the SAME parameter for a Gender/Age conflict.
 *
 * Two rows only conflict when they share the same Method (trimmed) and Unit (case / spacing ignored) AND their
 * Gender/Age overlaps for every birth date. A row with the same Method, Unit, Gender and Age band but a different
 * Lower or Upper limit is allowed (a copied range with changed limits); such a set then needs exactly one Default.
 *
 * @param candidate the range being added / edited
 * @param existing  all of the test's ranges
 * @param excludeId the id of the row being edited (left out of the comparison)
 * @returns 'duplicate' for an exact match, 'overlap' for a Gender/Age overlap, or null
 */
export function findRangeConflict(
  candidate: ReferenceRangeItem,
  existing: ReferenceRangeItem[],
  excludeId?: string,
): RangeConflict | null {
  if (!candidate.parameter && !candidate.parameterId) return null
  const { from: cFrom, to: cTo } = ageBoundsOfForm(candidate)

  for (const other of existing) {
    if (other.id === excludeId || other.id === candidate.id) continue
    if (!sameParameter(other, candidate)) continue
    if (trimmed(candidate.method) !== trimmed(other.method)) continue
    if (normalizeUnit(candidate.unit) !== normalizeUnit(other.unit)) continue
    if (!gendersOverlap(candidate.gender, other.gender)) continue

    const { from: oFrom, to: oTo } = ageBoundsOfForm(other)
    // Only a REAL overlap (shared ages for every birth date) is a conflict, as on the backend.
    if (classifyAgeOverlap(cFrom, cTo, oFrom, oTo) !== 'definite') continue

    const isExactDuplicate = candidate.gender === other.gender && ageRangeKey(cFrom, cTo) === ageRangeKey(oFrom, oTo)
    if (isExactDuplicate && !sameLimits(candidate, other)) continue
    return isExactDuplicate ? 'duplicate' : 'overlap'
  }
  return null
}

export const RANGE_CONFLICT_MESSAGE: Record<RangeConflict, string> = {
  duplicate: 'A similar reference range already exists.',
  overlap: 'Overlapping reference range for this Gender/Age combination.',
}

/** The "Default" group key: same parameter, method (trimmed), unit (normalised), gender and exact age band. */
function defaultGroupKey(r: ReferenceRangeItem): string {
  const { from, to } = ageBoundsOfForm(r)
  return [parameterKey(r), trimmed(r.method), normalizeUnit(r.unit), r.gender, ageRangeKey(from, to)].join('\u0000')
}

/** Human-readable group description for the error messages. */
function describeDefaultGroup(r: ReferenceRangeItem): string {
  const method = trimmed(r.method) || 'no method'
  const unit = trimmed(r.unit) || 'no unit'
  return `${r.parameter} — ${method} · ${unit} (${r.gender}, ${r.ageFrom || '0'}-${r.ageTo || '999'} ${r.ageToUnit})`
}

/** Whether two ranges belong to the same Default group (setting one as Default un-defaults the other). */
export function isSameDefaultGroup(a: ReferenceRangeItem, b: ReferenceRangeItem): boolean {
  return defaultGroupKey(a) === defaultGroupKey(b)
}

function groupByDefaultKey(ranges: ReferenceRangeItem[]): Map<string, ReferenceRangeItem[]> {
  const groups = new Map<string, ReferenceRangeItem[]>()
  for (const r of ranges) {
    const key = defaultGroupKey(r)
    const group = groups.get(key)
    if (group) group.push(r)
    else groups.set(key, [r])
  }
  return groups
}

/** Groups of TWO OR MORE ranges with no Default (a single range needs none). Empty = every group is satisfied. */
export function findMissingDefaults(ranges: ReferenceRangeItem[]): string[] {
  const missing: string[] = []
  for (const group of groupByDefaultKey(ranges).values()) {
    if (group.length < 2 || group.some(r => r.isDefault)) continue
    missing.push(describeDefaultGroup(group[0]!))
  }
  return missing
}

/** Groups with more than one Default range (as ambiguous as none). Empty = every group is unambiguous. */
export function findDuplicateDefaults(ranges: ReferenceRangeItem[]): string[] {
  const duplicates: string[] = []
  for (const group of groupByDefaultKey(ranges).values()) {
    if (group.filter(r => r.isDefault).length < 2) continue
    duplicates.push(describeDefaultGroup(group[0]!))
  }
  return duplicates
}
