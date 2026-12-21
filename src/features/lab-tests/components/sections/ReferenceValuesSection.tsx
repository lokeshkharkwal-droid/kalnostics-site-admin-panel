'use client'

import { useState, type Dispatch, type SetStateAction } from 'react'
import { arrayMove } from '@dnd-kit/sortable'
import { AutosuggestInput, Button, Input, SortableList } from '@/shared/ui'
import type { LabTest, ReferenceValueItem } from '../../interfaces'
import { AGE_UNITS, GENDER_OPTIONS, METHODS, opts } from '../../utils/constants'
import { Modal } from '../Modal'
import { SelectField } from '../controls'
import { PencilIcon, PlusIcon, TrashIcon } from '../icons'
import { ParameterNameSelect } from './ParameterNameSelect'
import { validateAgeBounds } from '@/shared/utils/age-bounds'
import { DisplayTextarea } from './DisplayTextarea'

/* ─── Reference Values Section ─── */
export function ReferenceValuesSection({ data, setData }: { data: LabTest; setData: Dispatch<SetStateAction<LabTest>> }) {
  const methodSuggestions = Array.from(new Set([...METHODS, ...data.results.map(r => r.method)].filter(Boolean)))
  const [formOpen, setFormOpen] = useState(false)
  const [editItem, setEditItem] = useState<ReferenceValueItem | null>(null)
  const empty = (): ReferenceValueItem => ({
    id: `rv-${Date.now()}`, parameter: '', method: '', gender: 'All',
    ageFrom: '0', ageFromUnit: 'Years', ageTo: '999', ageToUnit: 'Years',
    displayRange: '', isDefault: false,
  })
  const [form, setForm] = useState<ReferenceValueItem>(empty())
  const [formError, setFormError] = useState<string | null>(null)

  const openForm = (item: ReferenceValueItem, editing: ReferenceValueItem | null) => {
    setForm(item); setEditItem(editing); setFormError(null); setFormOpen(true)
  }

  const handleSave = () => {
    // The age band is compared on the calendar, as the backend does ('15 Days to 1 Year' is valid).
    const error = validateAgeBounds(form)
    if (error) { setFormError(error); return }
    setData(prev => editItem
      ? { ...prev, referenceValues: prev.referenceValues.map(r => r.id === editItem.id ? form : r) }
      : { ...prev, referenceValues: [...prev.referenceValues, form] })
    setFormOpen(false)
  }
  const deleteValue = (id: string) => setData(prev => ({ ...prev, referenceValues: prev.referenceValues.filter(r => r.id !== id) }))

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-notion-sub">{data.referenceValues.length} reference value(s)</span>
        <Button size="sm" onClick={() => openForm(empty(), null)}><PlusIcon className="h-3.5 w-3.5" />Add Value</Button>
      </div>

      {/* Drag a row by its grip to reorder it; the order is saved as each row's sortOrder (mapping.ts). */}
      <SortableList items={data.referenceValues} getId={r => r.id} onMove={(from, to) => setData(prev => ({ ...prev, referenceValues: arrayMove(prev.referenceValues, from, to) }))} className="space-y-3">
        {(r, handle) => (
          <div className="flex items-start justify-between gap-3 rounded-lg border border-notion-line bg-notion-panel p-3">
            {handle}
            <div className="grid flex-1 grid-cols-4 gap-2 text-xs text-notion-sub">
              <span><strong>Parameter:</strong> {r.parameter || '—'}</span>
              <span><strong>Gender:</strong> {r.gender}</span>
              <span><strong>Age:</strong> {r.ageFrom}–{r.ageTo}</span>
              <span className="whitespace-pre-line"><strong>Display:</strong> {r.displayRange || '—'}</span>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <button type="button" title="Edit reference value" onClick={() => openForm({ ...r }, r)} className="rounded p-1.5 text-notion-sub hover:bg-notion-hover"><PencilIcon className="h-3.5 w-3.5" /></button>
              <button type="button" title="Delete reference value" onClick={() => deleteValue(r.id)} className="rounded p-1.5 text-notion-red hover:bg-notion-hover"><TrashIcon className="h-3.5 w-3.5" /></button>
            </div>
          </div>
        )}
      </SortableList>
      {data.referenceValues.length === 0 && (
        <div className="rounded-lg border border-dashed border-notion-line2 py-8 text-center text-sm text-notion-faint">No reference values added yet</div>
      )}

      {formOpen && (
        <Modal
          title={editItem ? 'Edit Reference Value' : 'Add Reference Value'}
          size="lg"
          onClose={() => setFormOpen(false)}
          footer={<>
            <Button variant="secondary" onClick={() => setFormOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={!form.displayRange.trim()}>Save Value</Button>
          </>}
        >
          <div className="grid grid-cols-2 gap-3">
            <ParameterNameSelect results={data.results} value={form} onChange={pick => setForm(p => ({ ...p, ...pick }))} />
            <AutosuggestInput label="Method" value={form.method} onChange={v => setForm(p => ({ ...p, method: v }))} suggestions={methodSuggestions} placeholder="Type or select a method…" />
            <SelectField label="Gender" value={form.gender} onChange={v => setForm(p => ({ ...p, gender: v }))} options={opts(GENDER_OPTIONS)} />
            <div className="grid grid-cols-2 gap-2">
              <Input label="Age From" type="number" value={form.ageFrom} onChange={e => setForm(p => ({ ...p, ageFrom: e.target.value }))} />
              <SelectField label="Unit" value={form.ageFromUnit} onChange={v => setForm(p => ({ ...p, ageFromUnit: v }))} options={opts(AGE_UNITS)} />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Input label="Age To" type="number" value={form.ageTo} onChange={e => setForm(p => ({ ...p, ageTo: e.target.value }))} />
              <SelectField label="Unit" value={form.ageToUnit} onChange={v => setForm(p => ({ ...p, ageToUnit: v }))} options={opts(AGE_UNITS)} />
            </div>
            <div className="col-span-2">
              <DisplayTextarea
                label={<>Display of Reference Value <span className="text-notion-red">*</span></>}
                value={form.displayRange}
                onChange={v => setForm(p => ({ ...p, displayRange: v }))}
              />
            </div>
          </div>
          {formError && <p className="mt-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-notion-red" role="alert">{formError}</p>}
        </Modal>
      )}
    </div>
  )
}
