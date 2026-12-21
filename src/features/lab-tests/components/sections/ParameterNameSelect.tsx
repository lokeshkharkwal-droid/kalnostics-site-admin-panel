'use client'

import { parameterOptions, resultFor } from '@/shared/utils/parameter-link'
import type { ResultItem } from '../../interfaces'
import { SelectField } from '../controls'

/** What the picker hands back: the chosen parameter's id (the link) and its current name (for display). */
export interface ParameterPick {
  parameterId: string
  parameter: string
}

/**
 * Picks a parameter from the test's result parameters for a reference range / value. The choice is restricted
 * to existing parameters, one option per result row, so two parameters with the same name stay distinguishable
 * (the label then carries the group or code). The item is tied to the parameter by its id, so renaming the
 * parameter later cannot detach it (see `@/shared/utils/parameter-link` and `mapping.ts` `resultToDto`).
 */
export function ParameterNameSelect({
  results, value, onChange, disabled,
}: {
  results: ResultItem[]
  /** The item being edited: its `parameterId`, or for an item without one its `parameter` name, selects the option. */
  value: { parameter: string; parameterId?: string }
  onChange: (pick: ParameterPick) => void
  disabled?: boolean
}) {
  const options = parameterOptions(results)
  const selectedId = resultFor(value, results)?.id ?? ''
  const handle = (id: string) => {
    const result = results.find(r => r.id === id)
    if (result) onChange({ parameterId: result.id, parameter: result.parameterName })
  }
  return (
    <SelectField
      label="Parameter"
      value={selectedId}
      onChange={handle}
      disabled={disabled}
      placeholder={options.length ? 'Select parameter…' : 'Add a result parameter first'}
      options={options.map(o => ({ value: o.id, label: o.label }))}
    />
  )
}
