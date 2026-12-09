'use client'

import { useMemo, useState } from 'react'
import { Button, Input } from '@/shared/ui'
import { tokenize, validateFormula, type FormulaParam } from '@/shared/utils/formula'
import { Label, SelectField } from '../../controls'
import { CloseIcon, SigmaIcon } from '../../icons'

/** A parameter available for reference in a formula (any group of the test). */
export interface FormulaBuilderParam {
  groupName: string
  parameterCode: string
  parameterName: string
}

/** Operator palette with a short tooltip each. `**` is power (`^` is accepted when typed), `//` floor division, `%` modulus. */
const OPERATORS: readonly { symbol: string; title: string }[] = [
  { symbol: '+', title: 'Addition' },
  { symbol: '-', title: 'Subtraction' },
  { symbol: '*', title: 'Multiplication' },
  { symbol: '/', title: 'Division' },
  { symbol: '%', title: 'Modulus (remainder), e.g. 10 % 3 = 1' },
  { symbol: '**', title: 'Exponentiation (power), e.g. 2 ** 3 = 8' },
  { symbol: '//', title: 'Floor division (rounded down), e.g. 10 // 3 = 3' },
  { symbol: '(', title: 'Open bracket' },
  { symbol: ')', title: 'Close bracket' },
]

/**
 * Visual builder for a calculated parameter's formula, ported from the business FE
 * (kaltros-fe `MasterData/components/FormulaBuilder.tsx`). The formula is stored as a string of parameter
 * codes and operators (e.g. `(HB + HCT) / 2`); the builder inserts space-separated tokens so it stays
 * well-formed, shows the referenced parameters by name, and checks syntax / references / self-reference live.
 * References are any parameter of this test, across all its groups.
 */
export function FormulaBuilder({ value, onChange, params, selfCode }: {
  value: string
  onChange: (v: string) => void
  params: FormulaBuilderParam[]
  /** The code of the parameter that owns this formula (it cannot reference itself). */
  selfCode: string
}) {
  const [selectedGroup, setSelectedGroup] = useState('')
  const [numberDraft, setNumberDraft] = useState('')

  /** Pickable parameters by group (the owning parameter and code-less rows are left out). */
  const groups = useMemo(() => {
    const map = new Map<string, FormulaBuilderParam[]>()
    for (const p of params) {
      if (!p.parameterCode.trim() || p.parameterCode === selfCode) continue
      const key = p.groupName || 'Ungrouped'
      const list = map.get(key)
      if (list) list.push(p)
      else map.set(key, [p])
    }
    return map
  }, [params, selfCode])

  const nameByCode = useMemo(() => {
    const m = new Map<string, string>()
    for (const p of params) if (p.parameterCode) m.set(p.parameterCode, p.parameterName || p.parameterCode)
    return m
  }, [params])

  const formulaParams: FormulaParam[] = useMemo(
    () => params.filter(p => p.parameterCode).map(p => ({ code: p.parameterCode, isCalculated: false })),
    [params],
  )
  const error = useMemo(() => validateFormula(value, selfCode, formulaParams), [value, selfCode, formulaParams])

  const tokens = useMemo(() => tokenize(value), [value])
  const referencedNames = tokens
    ? Array.from(new Set(tokens.filter(t => t.type === 'ident').map(t => t.value))).map(c => nameByCode.get(c) ?? c)
    : []

  const append = (token: string) => {
    const base = value.trim()
    onChange(base ? `${base} ${token}` : token)
  }
  const backspace = () => {
    const parts = value.trim().split(/\s+/).filter(Boolean)
    parts.pop()
    onChange(parts.join(' '))
  }
  const insertNumber = () => {
    const v = numberDraft.trim()
    if (/^[0-9]+(\.[0-9]+)?$/.test(v)) append(v)
    setNumberDraft('')
  }

  const groupParams = selectedGroup ? groups.get(selectedGroup) ?? [] : []

  return (
    <div className="space-y-3">
      {/* Formula preview: references shown by parameter name */}
      <div>
        <Label>Formula</Label>
        <div className="mt-1 flex min-h-[38px] flex-wrap items-center gap-1.5 rounded-md border border-notion-line2 bg-white px-2.5 py-1.5" data-testid="formula-preview">
          <SigmaIcon className="h-3.5 w-3.5 shrink-0 text-notion-faint" />
          {tokens && tokens.length > 0 ? (
            tokens.map((t, i) => (
              <span
                key={i}
                className={t.type === 'ident'
                  ? 'inline-flex items-center rounded border border-blue-200 bg-blue-50 px-1.5 py-0.5 text-[11px] text-notion-blue'
                  : 'px-0.5 font-mono text-[13px] text-notion-text'}
              >
                {t.type === 'ident' ? nameByCode.get(t.value) ?? t.value : t.value}
              </span>
            ))
          ) : value.trim() ? (
            // Not tokenisable (e.g. an older free-text formula): show it as typed.
            <span className="font-mono text-[13px] text-notion-text">{value}</span>
          ) : (
            <span className="text-[11px] text-notion-faint">Build a formula using the controls below…</span>
          )}
        </div>
        {error
          ? <p className="mt-1 text-[11px] text-notion-red" role="alert">{error}</p>
          : <p className="mt-1 text-[11px] text-notion-faint">Reference parameters from any group and combine them with + − × ÷ % ** // and brackets.</p>}
      </div>

      {/* Group → parameter picker */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <SelectField
          label="Group"
          value={selectedGroup}
          onChange={setSelectedGroup}
          placeholder={groups.size ? 'Select group…' : 'No other parameters yet'}
          options={Array.from(groups.keys()).map(g => ({ value: g, label: g }))}
        />
        <SelectField
          label="Parameter"
          value=""
          onChange={code => { if (code) append(code) }}
          disabled={!selectedGroup}
          placeholder="Insert parameter…"
          options={groupParams.map(p => ({ value: p.parameterCode, label: `${p.parameterName || p.parameterCode} (${p.parameterCode})` }))}
        />
      </div>

      {/* Operators, number entry and editing */}
      <div className="flex flex-wrap items-center gap-1.5">
        {OPERATORS.map(op => (
          <Button key={op.symbol} type="button" size="sm" variant="secondary" title={op.title} className="min-w-8 font-mono" onClick={() => append(op.symbol)}>
            {op.symbol}
          </Button>
        ))}
        <div className="flex items-center gap-1">
          <Input
            className="w-24"
            placeholder="Number"
            aria-label="Number"
            value={numberDraft}
            onChange={e => setNumberDraft(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); insertNumber() } }}
          />
          <Button type="button" size="sm" variant="secondary" onClick={insertNumber}>Add</Button>
        </div>
        <div className="ml-auto flex items-center gap-1.5">
          <Button type="button" size="sm" variant="secondary" onClick={backspace} disabled={!value.trim()}>Back</Button>
          <Button type="button" size="sm" variant="secondary" onClick={() => onChange('')} disabled={!value.trim()}>
            <CloseIcon className="h-3.5 w-3.5" />Clear
          </Button>
        </div>
      </div>

      {referencedNames.length > 0 && <p className="text-[11px] text-notion-sub">References: {referencedNames.join(', ')}</p>}
    </div>
  )
}
