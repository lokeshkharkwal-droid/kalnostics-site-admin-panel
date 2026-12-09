'use client'

import { TextArea } from '../controls'

/**
 * "Display of Reference Range / Value": free text with one line per row (Enter adds a line). The lines are kept
 * as one string joined by "\n", the same shape the Business Admin form stores, so a multi-line display
 * round-trips between the two portals.
 */
export function DisplayTextarea({ label, value, onChange }: {
  label: React.ReactNode
  value: string
  onChange: (next: string) => void
}) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-xs font-medium text-notion-sub">{label}</span>
      <TextArea rows={3} value={value} onChange={e => onChange(e.target.value)} placeholder="One line per row" />
      <span className="text-[11px] text-notion-faint">Press Enter for a new line.</span>
    </div>
  )
}
