/**
 * Longest rich-text note, in characters of the stored HTML, accepted for a lab test's notes fields (Useful For /
 * Interpretation of Results / Limitations / Remarks / References).
 *
 * The cap is deliberately huge (roughly 500 pages): it only exists so one bad save cannot write megabytes into a
 * single field.
 *
 * MIRRORS the backend's `NOTE_MAX_LENGTH` (`src/common/validators/note-max-length.validator.ts`, enforced by the
 * `@RichTextNote` decorator on the lab-test DTOs) and the Kaltros frontend's `src/utils/text-limits.ts`. Change them
 * together.
 */
export const NOTE_MAX_LENGTH = 1_000_000

/** The counter appears once a note reaches this share of the limit (so a normal note never shows one). */
const WARN_FROM = 0.8

export type NoteLimitState = 'ok' | 'near' | 'over'

/**
 * Where a note stands against the limit.
 *
 * @param length characters in the note (its HTML)
 * @param max the limit (defaults to the shared one)
 * @returns "ok" below 80% of the limit, "near" from 80% to the limit inclusive, "over" above it
 */
export function noteLimitState(length: number, max: number = NOTE_MAX_LENGTH): NoteLimitState {
  if (length > max) return 'over'
  return length >= max * WARN_FROM ? 'near' : 'ok'
}

/** A count with thousands separators ("1,000,000"), the same way the backend writes it. */
export function formatCount(n: number): string {
  return n.toLocaleString('en-US')
}

/**
 * The message for a note over the limit. Same wording as the backend's validation message, so the user reads the
 * same sentence whether the screen or the server catches it.
 *
 * @param label the field's name as the user sees it, e.g. "Useful For"
 * @param length characters in the note
 * @param max the limit (defaults to the shared one)
 */
export function noteTooLongText(label: string, length: number, max: number = NOTE_MAX_LENGTH): string {
  return `${label} is too long (${formatCount(length)} characters). The maximum is ${formatCount(max)} characters.`
}
