'use client'

import { ActionMenu, AutosuggestInput, DataTable, Input, type Column } from '@/shared/ui'
import type { ResultItem } from '../../../interfaces'
import { NO_ABNORMAL_FLAG_LABEL, abnormalFlagOptionsFor, flagLabelForResultType } from '../../../utils/abnormalFlag'
import { PARAMETER_TYPES, RESULT_ROUNDINGS, RESULT_TYPES, opts } from '../../../utils/constants'
import { SelectField } from '../../controls'
import type { ConfigPanelKey } from './ParameterConfigPanel'

export const TOGGLEABLE_COLUMNS = [
  { key: 'parameterName', label: 'Parameter Name' },
  { key: 'parameterCode', label: 'Parameter Code' },
  { key: 'method', label: 'Method' },
  { key: 'reportingUnit', label: 'Reporting Unit' },
  { key: 'resultType', label: 'Result Type' },
  { key: 'parameterType', label: 'Parameter Type' },
  { key: 'nabl', label: 'NABL' },
  { key: 'cap', label: 'CAP' },
  { key: 'resultRounding', label: 'Result Rounding Type' },
  { key: 'abnormalFlagLogic', label: 'Abnormal Flag Logic' },
] as const
export type ToggleableColumnKey = typeof TOGGLEABLE_COLUMNS[number]['key']

const YES_NO = [{ value: 'yes', label: 'Yes' }, { value: 'no', label: 'No' }]

/** Stops a cell interaction from also bubbling up to the row's onClick (expand). */
function stop(e: React.SyntheticEvent) { e.stopPropagation() }

export function ParametersTable({
  rows, visibleColumnKeys, methodSuggestions,
  onUpdateRow, onDeleteRow, onExpand, onOpenSubpanel, onReorder,
}: {
  rows: ResultItem[]
  visibleColumnKeys: Set<ToggleableColumnKey>
  methodSuggestions: string[]
  onUpdateRow: (id: string, patch: Partial<ResultItem>) => void
  onDeleteRow: (id: string) => void
  onExpand: (id: string) => void
  onOpenSubpanel: (id: string, key: ConfigPanelKey) => void
  /** Drag-to-reorder: move the row at `from` to `to` (its place is saved as the parameter's sortOrder). */
  onReorder: (from: number, to: number) => void
}) {
  const columns: Column<ResultItem>[] = [
    {
      id: '#',
      header: '#',
      width: 60,
      minWidth: 60,
      resizable: false,
      truncate: false,
      cell: (_row, index) => <span className="text-xs text-notion-sub">{index + 1}</span>,
    },
  ]

  if (visibleColumnKeys.has('parameterName')) columns.push({
    id: 'parameterName', header: 'Parameter Name*', width: 170, truncate: false,
    cell: row => (
      <div onClick={stop}>
        <Input value={row.parameterName} onChange={e => onUpdateRow(row.id, { parameterName: e.target.value })} />
      </div>
    ),
  })
  if (visibleColumnKeys.has('parameterCode')) columns.push({
    id: 'parameterCode', header: 'Parameter Code*', width: 140, truncate: false,
    cell: row => (
      <div onClick={stop}>
        <Input value={row.parameterCode} onChange={e => onUpdateRow(row.id, { parameterCode: e.target.value })} />
      </div>
    ),
  })
  if (visibleColumnKeys.has('method')) columns.push({
    id: 'method', header: 'Method', width: 190, truncate: false,
    cell: row => (
      <div onClick={stop}>
        <AutosuggestInput value={row.method} onChange={v => onUpdateRow(row.id, { method: v })} suggestions={methodSuggestions} placeholder="Type or select…" />
      </div>
    ),
  })
  if (visibleColumnKeys.has('reportingUnit')) columns.push({
    id: 'reportingUnit', header: 'Reporting Unit', width: 130, truncate: false,
    cell: row => (
      <div onClick={stop}>
        <Input value={row.reportingUnit} onChange={e => onUpdateRow(row.id, { reportingUnit: e.target.value })} />
      </div>
    ),
  })
  if (visibleColumnKeys.has('resultType')) columns.push({
    id: 'resultType', header: 'Result Type', width: 160, truncate: false,
    cell: row => (
      <div onClick={stop}>
        <SelectField value={row.resultType} onChange={v => onUpdateRow(row.id, {
          resultType: v,
          // A High Low style is Quantitative-only: moving away from Quantitative resets it to its basic style (a blank style stays blank).
          abnormalFlagLogic: flagLabelForResultType(row.abnormalFlagLogic, v),
        })} options={opts(RESULT_TYPES)} />
      </div>
    ),
  })
  if (visibleColumnKeys.has('parameterType')) columns.push({
    id: 'parameterType', header: 'Parameter Type', width: 150, truncate: false,
    cell: row => (
      <div onClick={stop}>
        <SelectField value={row.parameterType} onChange={v => onUpdateRow(row.id, { parameterType: v })} options={opts(PARAMETER_TYPES)} />
      </div>
    ),
  })
  if (visibleColumnKeys.has('nabl')) columns.push({
    id: 'nabl', header: 'NABL', width: 90, truncate: false,
    cell: row => (
      <div onClick={stop}>
        <SelectField value={row.nabl ? 'yes' : 'no'} onChange={v => onUpdateRow(row.id, { nabl: v === 'yes' })} options={YES_NO} />
      </div>
    ),
  })
  if (visibleColumnKeys.has('cap')) columns.push({
    id: 'cap', header: 'CAP', width: 90, truncate: false,
    cell: row => (
      <div onClick={stop}>
        <SelectField value={row.cap ? 'yes' : 'no'} onChange={v => onUpdateRow(row.id, { cap: v === 'yes' })} options={YES_NO} />
      </div>
    ),
  })
  if (visibleColumnKeys.has('resultRounding')) columns.push({
    id: 'resultRounding', header: 'Result Rounding Type', width: 190, truncate: false,
    cell: row => (
      <div onClick={stop}>
        {/* A fixed list: free text that matched no rounding type used to be dropped on save without a word. A saved
            value that is not on the list (e.g. "Nearest Integer") is still offered so it shows. */}
        <SelectField
          value={row.resultRounding}
          onChange={v => onUpdateRow(row.id, { resultRounding: v })}
          options={opts(row.resultRounding && !RESULT_ROUNDINGS.includes(row.resultRounding) ? [row.resultRounding, ...RESULT_ROUNDINGS] : RESULT_ROUNDINGS)}
          placeholder="Not set"
        />
      </div>
    ),
  })
  if (visibleColumnKeys.has('abnormalFlagLogic')) columns.push({
    id: 'abnormalFlagLogic', header: 'Abnormal Flag Logic', width: 240, truncate: false,
    cell: row => (
      <div onClick={stop}>
        <SelectField value={row.abnormalFlagLogic} onChange={v => onUpdateRow(row.id, { abnormalFlagLogic: v })} options={abnormalFlagOptionsFor(row.resultType)} placeholder={NO_ABNORMAL_FLAG_LABEL} />
      </div>
    ),
  })

  return (
    <DataTable<ResultItem>
      frame={false}
      columns={columns}
      rows={rows}
      rowKey={r => r.id}
      onRowClick={row => onExpand(row.id)}
      onReorder={onReorder}
      emptyMessage="No parameters yet — click “Add Parameter” to start."
      actions={row => (
        <ActionMenu
          items={[
            { label: 'Reflex Test', onClick: () => onOpenSubpanel(row.id, 'reflexTest') },
            { label: 'Calculation Formula', onClick: () => onOpenSubpanel(row.id, 'calculationFormula') },
            { label: 'Result Suggestion', onClick: () => onOpenSubpanel(row.id, 'resultSuggestions') },
            { label: 'Default Value', onClick: () => onOpenSubpanel(row.id, 'defaultValue') },
            { label: 'Overall Result', onClick: () => onOpenSubpanel(row.id, 'overallResult') },
            { label: 'Allowable Units', onClick: () => onOpenSubpanel(row.id, 'allowableUnits') },
            { label: 'Notes', onClick: () => onOpenSubpanel(row.id, 'notes') },
            { label: 'Delete Parameter', variant: 'danger', onClick: () => onDeleteRow(row.id) },
          ]}
        />
      )}
    />
  )
}
