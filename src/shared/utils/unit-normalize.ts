/**
 * A unit as it is compared: trimmed, runs of whitespace collapsed to one space, lower case.
 * Two spellings that differ only in letter case or surrounding / repeated spaces are the same
 * unit ('g/dL' = 'g/dl' = ' g/dL '; 'uIU/mL' = 'uIu/mL').
 *
 * Deliberately NOT a unit converter and not an alias table: 'g / dL' (spaces inside),
 * '10^3/uL' vs '10³/µL' and 'g/dL' vs 'g/L' stay different, so unknown spellings fail safe.
 *
 * Ported from the business FE (kaltros-fe `src/utils/unit-normalize.ts`). The backend has the identical
 * function in `src/common/utils/unit-normalize.util.ts`; all three must stay in step.
 *
 * @param unit the unit text as typed or stored (may be missing)
 * @returns the unit in its comparison form; '' for a missing or blank unit
 */
export function normalizeUnit(unit: string | null | undefined): string {
  return (unit ?? '').trim().replace(/\s+/g, ' ').toLowerCase()
}
