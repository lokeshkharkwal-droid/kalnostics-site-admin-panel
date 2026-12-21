import { api } from '@/shared/services/api'

/* ═══════════════════════════════════════════════════════════════════════
   CLASSIFICATION NAMES — the lab-test read endpoint returns only the
   Department / Category / Sub Category ids, so the Edit form resolves their
   display names from the SITE_ADMIN catalogue templates (same approach as the
   Business Admin form's `resolveClassificationNames`). The dropdown options
   themselves come from each catalogue feature's `fetch…OptionsPage`.
   ═══════════════════════════════════════════════════════════════════════ */

const SA = '/api/v1/siteadmin'

/** One template's name by id; '' on any failure (e.g. a since-deleted template), without an error toast. */
async function nameOf(path: string, id: string): Promise<string> {
  try {
    const res = await api.get<{ name?: string }>(`${SA}/${path}/${id}`, { skipErrorToast: true })
    return res.data?.name ?? ''
  } catch {
    return ''
  }
}

/** Display names for a lab test's classification ids. */
export interface ClassificationNames {
  department: string
  category: string
  subCategory: string
}

/**
 * Resolve the display names of a lab test's Department / Category / Sub Category
 * (empty ids resolve to '' without a request; the lookups run in parallel).
 */
export async function resolveClassificationNames(ids: {
  departmentId?: string
  categoryId?: string
  subCategoryId?: string
}): Promise<ClassificationNames> {
  const [department, category, subCategory] = await Promise.all([
    ids.departmentId ? nameOf('departments', ids.departmentId) : '',
    ids.categoryId ? nameOf('categories', ids.categoryId) : '',
    ids.subCategoryId ? nameOf('sub-categories', ids.subCategoryId) : '',
  ])
  return { department, category, subCategory }
}
