/**
 * How a reference range / reference value is tied to its result parameter in the lab test form.
 * Ported from the business FE (kaltros-fe `src/utils/parameter-link.ts`).
 *
 * Linking by the parameter's NAME text broke in two ways: renaming a parameter left its ranges pointing at the
 * old name (they were dropped on save), and two parameters with the same name each received the other's ranges.
 * An item now carries the parameter's `parameterId` (the result row's id) and the name is kept only for display;
 * an item without an id still falls back to the name.
 */
export interface ParameterLinked {
  /** The parameter's display name; kept in step with the result row (see `syncParameterNames`). */
  parameter: string
  /** The result row's id. The link that survives a rename. */
  parameterId?: string
}

/** The fields of a result row the link needs. */
export interface ParameterRow {
  id: string
  parameterName: string
  parameterCode?: string
  groupName?: string
}

/** Whether `item` belongs to the result row `result`: by id when the item has one, otherwise by name. */
export function belongsToParameter(item: ParameterLinked, result: Pick<ParameterRow, 'id' | 'parameterName'>): boolean {
  return item.parameterId ? item.parameterId === result.id : item.parameter === result.parameterName
}

/** Whether two items are tied to the same parameter: by id when both have one, otherwise by name. */
export function sameParameter(a: ParameterLinked, b: ParameterLinked): boolean {
  if (a.parameterId && b.parameterId) return a.parameterId === b.parameterId
  return a.parameter === b.parameter
}

/** A text key for grouping items by parameter (the id when there is one). */
export function parameterKey(item: ParameterLinked): string {
  return item.parameterId ? `id:${item.parameterId}` : `name:${item.parameter}`
}

/** The result row an item belongs to, if any. */
export function resultFor<R extends Pick<ParameterRow, 'id' | 'parameterName'>>(item: ParameterLinked, results: R[]): R | undefined {
  return results.find(r => belongsToParameter(item, r))
}

/**
 * Keep the display name of every id-linked item equal to its result row's current name, so renaming a parameter
 * is reflected in its ranges and values. Items without an id, or whose parameter no longer exists, are left as
 * they are. Returns the same array when nothing changed.
 */
export function syncParameterNames<T extends ParameterLinked>(items: T[], results: Array<Pick<ParameterRow, 'id' | 'parameterName'>>): T[] {
  const nameById = new Map(results.map(r => [r.id, r.parameterName]))
  let changed = false
  const out = items.map(item => {
    const name = item.parameterId ? nameById.get(item.parameterId) : undefined
    if (name !== undefined && name !== item.parameter) {
      changed = true
      return { ...item, parameter: name }
    }
    return item
  })
  return changed ? out : items
}

/**
 * `syncParameterNames` for a whole test form: every reference range and value follows its parameter's current
 * name. Returns the same object when nothing changed (so it is safe to run on every state update).
 */
export function withSyncedParameterNames<
  T extends { results: ParameterRow[]; referenceRanges: ParameterLinked[]; referenceValues: ParameterLinked[] },
>(test: T): T {
  const referenceRanges = syncParameterNames(test.referenceRanges, test.results)
  const referenceValues = syncParameterNames(test.referenceValues, test.results)
  if (referenceRanges === test.referenceRanges && referenceValues === test.referenceValues) return test
  return { ...test, referenceRanges, referenceValues }
}

/**
 * The options of the 'Parameter' picker: one per result row (so two parameters with the same name stay
 * distinguishable), labelled with the name, plus its group or code when the name is not unique.
 */
export function parameterOptions(results: ParameterRow[]): Array<{ id: string; label: string }> {
  const named = results.filter(r => r.parameterName.trim())
  const count = new Map<string, number>()
  for (const r of named) count.set(r.parameterName, (count.get(r.parameterName) ?? 0) + 1)
  const used = new Map<string, number>()
  return named.map(r => {
    if ((count.get(r.parameterName) ?? 0) < 2) return { id: r.id, label: r.parameterName }
    const hint = r.groupName || r.parameterCode
    let label = hint ? `${r.parameterName} (${hint})` : r.parameterName
    const seen = used.get(label) ?? 0
    used.set(label, seen + 1)
    if (seen > 0) label = `${label} #${seen + 1}`
    return { id: r.id, label }
  })
}
