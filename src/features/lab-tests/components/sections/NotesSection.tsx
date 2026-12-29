'use client'

import dynamic from 'next/dynamic'
import type { LabTest } from '../../interfaces'
import { Label } from '../controls'

// The notes editor is TinyMCE (browser-only, large) — load it lazily,
// client-only (it is intentionally not re-exported from `@/shared/ui`).
const NotesRichTextEditor = dynamic(
  () => import('@/shared/ui/notes-rich-text-editor').then(m => m.NotesRichTextEditor),
  { ssr: false },
)

/* ─── Notes Section ───
   Same editor and sizing as Kaltros Business Admin > Master Data > Notes.
   Each editor starts at a fixed height (its `minHeight`) and never grows with
   its content: it scrolls instead, and the user resizes it by dragging its
   bottom-right handle (see NotesRichTextEditor `resizable`). */
export function NotesSection({ data, set }: { data: LabTest; set: (f: keyof LabTest, v: unknown) => void }) {
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-1.5">
        <Label>Useful For</Label>
        <NotesRichTextEditor resizable value={data.usefulFor} onChange={v => set('usefulFor', v)} placeholder="Enter useful for information…" />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label>Interpretation of Results</Label>
        <NotesRichTextEditor resizable value={data.interpretation} onChange={v => set('interpretation', v)} placeholder="Enter interpretation…" />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label>Limitations</Label>
        <NotesRichTextEditor resizable value={data.limitations} onChange={v => set('limitations', v)} placeholder="Enter limitations…" minHeight={72} />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label>Remarks</Label>
        <NotesRichTextEditor resizable value={data.remarks} onChange={v => set('remarks', v)} placeholder="Enter remarks…" minHeight={72} />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label>References</Label>
        <NotesRichTextEditor resizable value={data.references} onChange={v => set('references', v)} placeholder="Enter references…" minHeight={72} />
      </div>
    </div>
  )
}
