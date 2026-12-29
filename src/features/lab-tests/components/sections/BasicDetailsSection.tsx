'use client'

import { Input, Label, PaginatedSelect, type SelectOption } from '@/shared/ui'
import { fetchDepartmentOptionsPage } from '@/features/departments/services/departments.api'
import { fetchCategoryOptionsPage } from '@/features/categories/services/categories.api'
import { fetchSubCategoryOptionsPage } from '@/features/sub-categories/services/sub-categories.api'
import type { LabTest } from '../../interfaces'
import { APPROVAL_WORKFLOWS, INTERVAL_UNITS, PROCESS_METHODS, SAMPLE_PRIORITIES, opts } from '../../utils/constants'
import { SelectField, YesNoField } from '../controls'
import { AgeRestrictionFields } from './AgeRestrictionFields'

/* ─── Basic Details Section ───
   Same fields and order as the Business Admin form. Department / Category /
   Sub Category pick from the SITE_ADMIN catalogue templates (all optional).
   Unlike the Business Admin form they cascade: a chosen Department narrows the
   Category list to its categories, a chosen Category narrows the Sub Category
   list to its sub-categories (nothing chosen above = the full list), and
   changing a parent clears the fields below it. Only genuinely tenant-scoped
   fields are omitted — Report Template / PDF Settings / Image Settings /
   Mandatory Test — because they reference per-tenant data that doesn't exist on
   a SITE_ADMIN global template. Approval Workflow and the repeat-interval
   override are plain config and are kept identical to the Business Admin form. */
export function BasicDetailsSection({ data, set }: { data: LabTest; set: (f: keyof LabTest, v: unknown) => void }) {
  /* The {id,label} value the select needs, from the stored id + name. */
  const opt = (id: string, name: string): SelectOption | null => (id ? { id, label: name || id } : null)
  const onDepartment = (o: SelectOption | null) => {
    const id = o?.id ?? ''
    if (id !== data.departmentId) {
      set('categoryId', ''); set('category', '')
      set('subCategoryId', ''); set('subCategory', '')
    }
    set('departmentId', id); set('department', o?.label ?? '')
  }
  const onCategory = (o: SelectOption | null) => {
    const id = o?.id ?? ''
    if (id !== data.categoryId) {
      set('subCategoryId', ''); set('subCategory', '')
    }
    set('categoryId', id); set('category', o?.label ?? '')
  }
  const onSubCategory = (o: SelectOption | null) => {
    set('subCategoryId', o?.id ?? ''); set('subCategory', o?.label ?? '')
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-4">
        <div className="col-span-2">
          <Input label="Test Name *" value={data.testName} onChange={e => set('testName', e.target.value)} />
        </div>
        <Input label="Test Display Name" value={data.testDisplay} onChange={e => set('testDisplay', e.target.value)} />
        <Input label="Test Code *" value={data.testCode} onChange={e => set('testCode', e.target.value)} />
        <div className="col-span-2">
          <Input label="AKA (Also Known As)" value={data.aka} onChange={e => set('aka', e.target.value)} />
        </div>
        <div className="flex flex-col gap-1">
          <Label>Department</Label>
          <PaginatedSelect
            value={opt(data.departmentId, data.department)}
            onChange={onDepartment}
            queryKey={['siteadmin', 'lab-test-department-options']}
            fetchPage={fetchDepartmentOptionsPage}
            placeholder="Select department…"
            emptyText="No departments"
          />
        </div>
        <div className="flex flex-col gap-1">
          <Label>Category</Label>
          <PaginatedSelect
            value={opt(data.categoryId, data.category)}
            onChange={onCategory}
            queryKey={['siteadmin', 'lab-test-category-options', data.departmentId]}
            fetchPage={p => fetchCategoryOptionsPage(p, { departmentId: data.departmentId || undefined })}
            placeholder="Select category…"
            emptyText={data.departmentId ? 'No categories in this department' : 'No categories'}
          />
        </div>
        <div className="flex flex-col gap-1">
          <Label>Sub Category</Label>
          <PaginatedSelect
            value={opt(data.subCategoryId, data.subCategory)}
            onChange={onSubCategory}
            queryKey={['siteadmin', 'lab-test-sub-category-options', data.categoryId]}
            fetchPage={p => fetchSubCategoryOptionsPage(p, { categoryId: data.categoryId || undefined })}
            placeholder="Select sub-category…"
            emptyText={data.categoryId ? 'No sub-categories in this category' : 'No sub-categories'}
          />
        </div>
        <SelectField label="Process Method" value={data.processMethod} onChange={v => set('processMethod', v)} options={opts(PROCESS_METHODS)} />
        {/* The blank "Select…" choice is needed: without it a native select shows the first option while nothing is stored, and that option can never be picked. Blank = no workflow (cleared on save). */}
        <SelectField label="Approval Workflow" value={data.approvalWorkflow} onChange={v => set('approvalWorkflow', v)} options={opts(APPROVAL_WORKFLOWS)} placeholder="Select…" />
        <Input label="ICD Code" value={data.icdCode} onChange={e => set('icdCode', e.target.value)} />
        <Input label="LOINC Code" value={data.loincCode} onChange={e => set('loincCode', e.target.value)} />
        <div className="col-span-2">
          <Input label="Clinical Tags" placeholder="e.g. Anemia, Cardiac…" value={data.clinicalTags} onChange={e => set('clinicalTags', e.target.value)} />
        </div>
        <SelectField label="Sample Priority Type" value={data.samplePriorityType} onChange={v => set('samplePriorityType', v)} options={opts(SAMPLE_PRIORITIES)} />
        <YesNoField label="Enable CMS" value={data.enable} onChange={x => set('enable', x)} />
        <YesNoField label="Allow Provisional Report" value={data.allowProvisionalReport} onChange={x => set('allowProvisionalReport', x)} />
      </div>

      <div className="grid grid-cols-3 gap-4 pt-1">
        <YesNoField label="Hide in Order Screen" value={data.hideInOrderScreen} onChange={x => set('hideInOrderScreen', x)} />
        <YesNoField label="Repeat Interval Restriction" value={data.repeatIntervalRestriction} onChange={x => set('repeatIntervalRestriction', x)} />
        <YesNoField label="Age Restriction" value={data.ageRestriction} onChange={x => set('ageRestriction', x)} />
      </div>

      {data.repeatIntervalRestriction && (
        <div className="grid grid-cols-3 gap-4 rounded-lg bg-notion-panel p-3">
          <Input label="Repeat Interval" type="number" value={data.intervalDuration} onChange={e => set('intervalDuration', e.target.value)} />
          <SelectField label="Interval Unit" value={data.intervalUnit} onChange={v => set('intervalUnit', v)} options={opts(INTERVAL_UNITS)} />
          <YesNoField label="Override Allowed" value={data.intervalOverrideAllowed} onChange={x => set('intervalOverrideAllowed', x)} />
        </div>
      )}

      {data.ageRestriction && <AgeRestrictionFields value={data} onChange={set} />}
    </div>
  )
}
