/* ══════════════════════════════════════════
   AGE-BOUND VALIDATION (calendar-aware), ported from the business FE (kaltros-fe
   src/utils/age-bounds.ts). Used by the lab-test Age Restriction check and the reference range / value age checks.

   Mirrors the backend rule (Kalnostic-new `common/utils/age-bounds.util.ts`) so the
   form rejects exactly what the backend would — and accepts everything it accepts.

   Age From and Age To are each a number plus a unit (Days / Months / Years) and may use
   different units ('15 Days' to '1 Year'). Months and years have variable length, so the
   two bounds are compared on the calendar, never as raw numbers or fixed day counts.

   Rule: both ends are inclusive and the 'To' bound covers its WHOLE unit. For a baby
   born on DOB the range covers every date x with
       DOB + From  <=  x  <  DOB + (To + 1 unit)
   so '1 Month to 11 Months' includes a patient aged 11 months 20 days. A range is valid
   when that span is non-empty for every possible birth date. Month arithmetic clamps to
   the last day of the month (31 Jan + 1 month = 28/29 Feb).

   Keep in sync with the backend; both are tested against the same cases.
══════════════════════════════════════════ */

export type AgeUnitLabel = 'Days' | 'Months' | 'Years'

export interface AgeBound {
  value: number
  unit: AgeUnitLabel
}

interface Ymd { y: number; m: number; d: number }

const MS_PER_DAY = 86_400_000

const daysInMonth = (y: number, m: number): number => new Date(Date.UTC(y, m, 0)).getUTCDate()

const toDayNumber = ({ y, m, d }: Ymd): number => Math.round(Date.UTC(y, m - 1, d) / MS_PER_DAY)

/** Add an age bound to a birth date on the calendar; returns days since 1970-01-01. */
export function addAgeBound(dob: Ymd, bound: AgeBound): number {
  switch (bound.unit) {
    case 'Days':
      return toDayNumber(dob) + bound.value
    case 'Months': {
      const index = dob.y * 12 + (dob.m - 1) + bound.value
      const y = Math.floor(index / 12)
      const m = (index % 12) + 1
      return toDayNumber({ y, m, d: Math.min(dob.d, daysInMonth(y, m)) })
    }
    case 'Years': {
      const y = dob.y + bound.value
      return toDayNumber({ y, m: dob.m, d: Math.min(dob.d, daysInMonth(y, dob.m)) })
    }
  }
}

/** One full 4-year calendar cycle containing a leap day (2024-01-01 .. 2027-12-31). */
const REFERENCE_DOBS: readonly Ymd[] = (() => {
  const dates: Ymd[] = []
  for (let y = 2024; y <= 2027; y++) {
    for (let m = 1; m <= 12; m++) {
      const last = daysInMonth(y, m)
      for (let d = 1; d <= last; d++) dates.push({ y, m, d })
    }
  }
  return dates
})()

const validityCache = new Map<string, boolean>()

/** True when `from .. to` is non-empty for every birth date ('To' covers its whole unit). */
export function isAgeRangeValid(from: AgeBound, to: AgeBound): boolean {
  const key = `${from.value}${from.unit}|${to.value}${to.unit}`
  const cached = validityCache.get(key)
  if (cached !== undefined) return cached
  const upper: AgeBound = { value: to.value + 1, unit: to.unit }
  const valid = REFERENCE_DOBS.every((dob) => addAgeBound(dob, from) < addAgeBound(dob, upper))
  validityCache.set(key, valid)
  return valid
}


/** `'15 Days'`, `'1 Year'` — unit singularised for a value of 1, for messages. */
export function formatAgeBound(bound: AgeBound): string {
  return `${bound.value} ${bound.value === 1 ? bound.unit.slice(0, -1) : bound.unit}`
}

const asUnit = (unit: string | undefined): AgeUnitLabel =>
  unit === 'Days' || unit === 'Months' || unit === 'Years' ? unit : 'Years'

/** The four age fields of a reference range / value, as the form holds them (strings). */
export interface AgeBoundsForm {
  ageFrom: string
  ageFromUnit: string
  ageTo: string
  ageToUnit: string
}

/**
 * Validate the four age fields of a reference range / value as the form holds them.
 * Empty values use the same defaults as the backend (0 Years to 999 Years).
 *
 * @returns an error message, or `null` when the bounds are valid
 */
export function validateAgeBounds(candidate: AgeBoundsForm): string | null {
  const fromText = candidate.ageFrom.trim()
  const toText = candidate.ageTo.trim()
  for (const [label, text] of [['Age From', fromText], ['Age To', toText]] as const) {
    if (text !== '' && !/^\d+$/.test(text)) return `${label} must be a whole number of 0 or more.`
  }
  const from: AgeBound = { value: fromText === '' ? 0 : Number(fromText), unit: asUnit(candidate.ageFromUnit) }
  const to: AgeBound = { value: toText === '' ? 999 : Number(toText), unit: asUnit(candidate.ageToUnit) }
  if (!isAgeRangeValid(from, to)) {
    return `Age From (${formatAgeBound(from)}) cannot be later than Age To (${formatAgeBound(to)}). Ages in different units are compared by calendar date.`
  }
  return null
}

/* ── Comparing two age ranges ──────────────────────────────────────────────────
   Used by the reference-range overlap check and the Default grouping so they agree
   with the calendar rule above (mirrors the backend `age-bounds.util.ts`). */

/** How two ranges relate over all possible birth dates. */
export type AgeOverlap =
  /** They never overlap, for any birth date. */
  | 'none'
  /** They overlap for some birth dates only (a calendar edge of a few days). Allowed. */
  | 'possible'
  /** They overlap for every birth date. A real overlap: rejected. */
  | 'definite'

interface RangeSpan { start: Int32Array; end: Int32Array }

const spanCache = new Map<string, RangeSpan>()

function spanOf(from: AgeBound, to: AgeBound): RangeSpan {
  const key = ageRangeKey(from, to)
  const cached = spanCache.get(key)
  if (cached) return cached
  const upper: AgeBound = { value: to.value + 1, unit: to.unit }
  const start = new Int32Array(REFERENCE_DOBS.length)
  const end = new Int32Array(REFERENCE_DOBS.length)
  REFERENCE_DOBS.forEach((dob, i) => {
    start[i] = addAgeBound(dob, from)
    end[i] = addAgeBound(dob, upper)
  })
  const span = { start, end }
  spanCache.set(key, span)
  return span
}

/**
 * Canonical text for one age bound: two bounds have the same key exactly when they land on the same
 * date for every birth date. Months and years are interchangeable (12 months is always exactly
 * 1 year), days are not, and a bound of zero is the birth date itself whatever its unit.
 */
export function ageBoundKey(bound: AgeBound): string {
  if (bound.value === 0) return 'Z'
  if (bound.unit === 'Days') return `D${bound.value}`
  return `M${bound.unit === 'Years' ? bound.value * 12 : bound.value}`
}

/** Canonical text for a whole range (`From .. To`, 'To' covering its whole unit). Equal keys = same ages. */
export function ageRangeKey(from: AgeBound, to: AgeBound): string {
  return `${ageBoundKey(from)}|${ageBoundKey({ value: to.value + 1, unit: to.unit })}`
}

/** Whether two age ranges overlap for no birth date, some, or all of them (they share a day of age). */
export function classifyAgeOverlap(aFrom: AgeBound, aTo: AgeBound, bFrom: AgeBound, bTo: AgeBound): AgeOverlap {
  const a = spanOf(aFrom, aTo)
  const b = spanOf(bFrom, bTo)
  let overlapping = 0
  for (let i = 0; i < a.start.length; i++) {
    if (Math.max(a.start[i]!, b.start[i]!) < Math.min(a.end[i]!, b.end[i]!)) overlapping++
  }
  if (overlapping === 0) return 'none'
  return overlapping === a.start.length ? 'definite' : 'possible'
}

/**
 * A range's Age From / Age To as bounds, from the four form strings. A blank value uses the backend
 * default (0 Years to 999 Years), an unknown unit is Years. Call only after `validateAgeBounds`.
 */
export function ageBoundsOfForm(r: AgeBoundsForm): { from: AgeBound; to: AgeBound } {
  const fromText = r.ageFrom.trim()
  const toText = r.ageTo.trim()
  return {
    from: { value: fromText === '' ? 0 : Number(fromText), unit: asUnit(r.ageFromUnit) },
    to: { value: toText === '' ? 999 : Number(toText), unit: asUnit(r.ageToUnit) },
  }
}
