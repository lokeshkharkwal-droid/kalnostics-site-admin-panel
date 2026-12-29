'use client'

import { useState, type Dispatch, type SetStateAction } from 'react'
import { cn } from '@/shared/utils'
import { arrayMove } from '@dnd-kit/sortable'
import { AutosuggestInput, Button, Input, SortableList } from '@/shared/ui'
import type { LabTest, ReferenceRangeItem } from '../../interfaces'
import { AGE_UNITS, GENDER_OPTIONS, METHODS, opts } from '../../utils/constants'
import { Modal } from '../Modal'
import { SelectField } from '../controls'
import { CopyIcon, PencilIcon, PlusIcon, StarIcon, TrashIcon } from '../icons'
import { ParameterNameSelect } from './ParameterNameSelect'
import { validateReferenceRange } from '../../utils/validate'
import { isSameDefaultGroup } from '../../utils/referenceRangeOverlap'
import { resultFor } from '@/shared/utils/parameter-link'
import { DisplayTextarea } from './DisplayTextarea'

/* ─── Reference Range Section ─── */
export function ReferenceRangeSection({ data, setData }: { data: LabTest; setData: Dispatch<SetStateAction<LabTest>> }) {
  const methodSuggestions = Array.from(new Set([...METHODS, ...data.results.map(r => r.method)].filter(Boolean)))
  const [formOpen, setFormOpen] = useState(false)
  const [editItem, setEditItem] = useState<ReferenceRangeItem | null>(null)
  const empty = (): ReferenceRangeItem => ({
    id: `rr-${Date.now()}`, parameter: '', method: '', unit: '', gender: 'All',
    ageFrom: '0', ageFromUnit: 'Years', ageTo: '999', ageToUnit: 'Years',
    lowerLimit: '', upperLimit: '', criticalMin: '', criticalMax: '', displayRange: '', isDefault: false,
  })
  const [form, setForm] = useState<ReferenceRangeItem>(empty())
  const [formError, setFormError] = useState<string | null>(null)

  const openForm = (item: ReferenceRangeItem, editing: ReferenceRangeItem | null) => {
    setForm(item); setEditItem(editing); setFormError(null); setFormOpen(true)
  }

  // "Save Range" runs the range's own checks (limits, calendar age band, no duplicate / overlap with
  // another range of the parameter) so a bad row is caught here, not only on the test's Save.
  const handleSave = () => {
    const others = data.referenceRanges.filter(r => r.id !== form.id)
    const error = validateReferenceRange(form, [...others, form])
    if (error) { setFormError(error); return }
    setData(prev => editItem
      ? { ...prev, referenceRanges: prev.referenceRanges.map(r => r.id === editItem.id ? form : r) }
      : { ...prev, referenceRanges: [...prev.referenceRanges, form] })
    setFormOpen(false)
  }
  // One Default per (parameter, method, unit, gender, age band) group, as the backend requires: marking a range
  // takes the mark off only the other ranges of ITS group; clicking a Default range unmarks it.
  const toggleDefault = (id: string) => setData(prev => {
    const target = prev.referenceRanges.find(r => r.id === id)
    if (!target) return prev
    return {
      ...prev,
      referenceRanges: prev.referenceRanges.map(r => {
        if (r.id === id) return { ...r, isDefault: !target.isDefault }
        return !target.isDefault && isSameDefaultGroup(target, r) ? { ...r, isDefault: false } : r
      }),
    }
  })
  // Duplicate: the Add form opens with every value of the range copied (a new id, never the Default), so only what
  // differs has to be changed. Saving it unchanged is caught as "A similar reference range already exists."
  const duplicateRange = (r: ReferenceRangeItem) => openForm({ ...r, id: empty().id, isDefault: false }, null)
  // Picking the parameter fills Method and Unit from its result row when they are still empty.
  const pickParameter = (pick: { parameterId: string; parameter: string }) => setForm(p => {
    const result = resultFor(pick, data.results)
    return {
      ...p,
      ...pick,
      method: p.method || result?.method || '',
      unit: p.unit || result?.reportingUnit || '',
    }
  })
  const deleteRange = (id: string) => setData(prev => ({ ...prev, referenceRanges: prev.referenceRanges.filter(r => r.id !== id) }))

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-notion-sub">{data.referenceRanges.length} reference range(s)</span>
        <Button size="sm" onClick={() => openForm(empty(), null)}><PlusIcon className="h-3.5 w-3.5" />Add Range</Button>
      </div>

      {/* Drag a row by its grip to reorder it; the order is saved as each row's sortOrder (mapping.ts). */}
      <SortableList items={data.referenceRanges} getId={r => r.id} onMove={(from, to) => setData(prev => ({ ...prev, referenceRanges: arrayMove(prev.referenceRanges, from, to) }))} className="space-y-3">
        {(r, handle) => (
          <div className={cn('flex items-start justify-between gap-3 rounded-lg border p-3', r.isDefault ? 'border-blue-200 bg-blue-50/40' : 'border-notion-line bg-notion-panel')}>
            {handle}
            <div className="grid flex-1 grid-cols-5 gap-2 text-xs text-notion-sub">
              <span><strong>Parameter:</strong> {r.parameter || '—'}</span>
              <span><strong>Gender:</strong> {r.gender}</span>
              <span><strong>Age:</strong> {r.ageFrom}–{r.ageTo} {r.ageToUnit}</span>
              <span><strong>Range:</strong> {r.lowerLimit || '—'} – {r.upperLimit || '—'}</span>
              <span className="whitespace-pre-line"><strong>Display:</strong> {r.displayRange || '—'}</span>
              {r.isDefault && <span className="flex items-center gap-1 text-notion-blue"><StarIcon className="h-3 w-3" />Default</span>}
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <button type="button" title="Edit reference range" onClick={() => openForm({ ...r }, r)} className="rounded p-1.5 text-notion-sub hover:bg-notion-hover"><PencilIcon className="h-3.5 w-3.5" /></button>
              <button type="button" title="Duplicate reference range" onClick={() => duplicateRange(r)} className="rounded p-1.5 text-notion-sub hover:bg-notion-hover"><CopyIcon className="h-3.5 w-3.5" /></button>
              <Button size="sm" variant="secondary" onClick={() => toggleDefault(r.id)}>{r.isDefault ? 'Unset Default' : 'Set Default'}</Button>
              <button type="button" title="Delete reference range" onClick={() => deleteRange(r.id)} className="rounded p-1.5 text-notion-red hover:bg-notion-hover"><TrashIcon className="h-3.5 w-3.5" /></button>
            </div>
          </div>
        )}
      </SortableList>
      {data.referenceRanges.length === 0 && (
        <div className="rounded-lg border border-dashed border-notion-line2 py-8 text-center text-sm text-notion-faint">No reference ranges added yet</div>
      )}

      {formOpen && (
        <Modal
          title={editItem ? 'Edit Reference Range' : 'Add Reference Range'}
          size="lg"
          onClose={() => setFormOpen(false)}
          footer={<>
            <Button variant="secondary" onClick={() => setFormOpen(false)}>Cancel</Button>
            <Button onClick={handleSave}>Save Range</Button>
          </>}
        >
          <div className="grid grid-cols-2 gap-3">
            <ParameterNameSelect results={data.results} value={form} onChange={pickParameter} />
            <AutosuggestInput label="Method" value={form.method} onChange={v => setForm(p => ({ ...p, method: v }))} suggestions={methodSuggestions} placeholder="Type or select a method…" />
            <Input label="Unit" value={form.unit} onChange={e => setForm(p => ({ ...p, unit: e.target.value }))} placeholder="e.g. mg/dL" />
            <SelectField label="Gender" value={form.gender} onChange={v => setForm(p => ({ ...p, gender: v }))} options={opts(GENDER_OPTIONS)} />
            <div className="grid grid-cols-2 gap-2">
              <Input label="Age From" type="number" value={form.ageFrom} onChange={e => setForm(p => ({ ...p, ageFrom: e.target.value }))} />
              <SelectField label="Unit" value={form.ageFromUnit} onChange={v => setForm(p => ({ ...p, ageFromUnit: v }))} options={opts(AGE_UNITS)} />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Input label="Age To" type="number" value={form.ageTo} onChange={e => setForm(p => ({ ...p, ageTo: e.target.value }))} />
              <SelectField label="Unit" value={form.ageToUnit} onChange={v => setForm(p => ({ ...p, ageToUnit: v }))} options={opts(AGE_UNITS)} />
            </div>
            <Input label="Lower Limit" value={form.lowerLimit} onChange={e => setForm(p => ({ ...p, lowerLimit: e.target.value }))} />
            <Input label="Upper Limit" value={form.upperLimit} onChange={e => setForm(p => ({ ...p, upperLimit: e.target.value }))} />
            <Input label="Critical Min" value={form.criticalMin} onChange={e => setForm(p => ({ ...p, criticalMin: e.target.value }))} />
            <Input label="Critical Max" value={form.criticalMax} onChange={e => setForm(p => ({ ...p, criticalMax: e.target.value }))} />
            <div className="col-span-2">
              <DisplayTextarea label="Display of Reference Range" value={form.displayRange} onChange={v => setForm(p => ({ ...p, displayRange: v }))} />
            </div>
          </div>
          {formError && <p className="mt-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-notion-red" role="alert">{formError}</p>}
        </Modal>
      )}
    </div>
  )
}
