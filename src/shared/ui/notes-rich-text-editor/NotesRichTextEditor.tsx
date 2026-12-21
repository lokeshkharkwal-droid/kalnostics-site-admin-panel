'use client'

import { useEffect, useRef, useState } from 'react'
import { Editor } from '@tinymce/tinymce-react'
import type { Editor as TinyMCEEditor } from 'tinymce'
import { NOTE_MAX_LENGTH } from '@/shared/utils'
import { normalizeEmpty } from './html'
import { createEditorInit, TINYMCE_SCRIPT_SRC } from './tinymce-config'
import { CharacterCounter } from './CharacterCounter'

/** TinyMCE events after which the content may have changed. */
const CHANGE_EVENTS = 'input change undo redo SetContent compositionend'

/** The editor's current HTML, `""` when empty. */
const readHtml = (editor: TinyMCEEditor) => normalizeEmpty(editor.getContent())

interface NotesRichTextEditorProps {
  value: string
  onChange: (html: string) => void
  placeholder?: string
  disabled?: boolean
  /** Height the content area starts at; it grows with its content unless `resizable`. */
  minHeight?: number
  /** Fixed-height mode (e.g. Lab Tests > Add/Edit Test > Notes): the editor
   * starts at `minHeight` and never grows with its content — it scrolls
   * instead — and only the user changes its height, by dragging the handle at
   * its bottom-right corner. Each editor keeps its own height. Off by default
   * (the editor auto-grows). */
  resizable?: boolean
  /** Length limit shown by the counter (default: the shared `NOTE_MAX_LENGTH`, the same rule the backend enforces).
   * Pass `null` to show no counter. The editor never blocks typing; saving is what is refused when over. */
  maxLength?: number | null
}

/**
 * Rich-text (WYSIWYG) field for a lab test's Notes (Useful For, Interpretation
 * of Results, Limitations, Remarks, References) — the same TinyMCE editor as
 * Kaltros Business Admin > Master Data (self-hosted; see ./tinymce-config.ts).
 * Persists plain HTML into the existing `string` fields, in the same shape
 * Kaltros stores (see ./html.ts).
 *
 * Client-only (touches `window`), so mount it via `next/dynamic` with
 * `ssr: false`.
 */
export function NotesRichTextEditor({
  value,
  onChange,
  placeholder,
  disabled = false,
  minHeight = 96,
  resizable = false,
  maxLength = NOTE_MAX_LENGTH,
}: NotesRichTextEditorProps) {
  /** The TinyMCE instance, once fully initialised (`null` while loading). */
  const [editor, setEditor] = useState<TinyMCEEditor | null>(null)

  // Latest callback, for the TinyMCE listener bound once at setup.
  const onChangeRef = useRef(onChange)
  onChangeRef.current = onChange

  /** The HTML last reported through `onChange` — a `value` prop equal to it
   * is just the caller echoing the editor's own edit back. */
  const emittedRef = useRef('')
  /** True while the wrapper itself sets the content (external sync), so that
   * isn't reported as a user edit. */
  const loadingRef = useRef(false)

  const [init] = useState(() =>
    createEditorInit({
      placeholder,
      minHeight,
      resizable,
      onReady: setEditor,
      setup: (ed) => {
        ed.on(CHANGE_EVENTS, () => {
          if (loadingRef.current || !ed.initialized) return
          const html = readHtml(ed)
          if (html === emittedRef.current) return
          emittedRef.current = html
          onChangeRef.current(html)
        })
      },
    }),
  )

  /* Push the caller's `value` into the editor — once it's ready, and again
     whenever `value` changes from outside. Skipped when the new `value` is
     already what's on screen — otherwise this would stomp the user's own
     in-progress keystrokes on every render.

     `resetContent` also resets the undo history — without that, this
     programmatic load would become an undo step of its own, so hitting Undo
     right after opening a field the user never touched would blank it. */
  useEffect(() => {
    if (!editor) return
    const incoming = value || ''
    if (incoming === emittedRef.current || incoming === readHtml(editor)) return
    loadingRef.current = true
    try {
      editor.resetContent(incoming)
    } finally {
      loadingRef.current = false
    }
    emittedRef.current = readHtml(editor)
    // The wordcount plugin only starts listening one tick after init, so it
    // misses a value loaded right at init and the status bar would read
    // "0 words" on a loaded note until the user types. Nudge it once it listens.
    const timer = window.setTimeout(() => {
      if (!editor.removed) editor.dispatch('ViewUpdate')
    }, 0)
    return () => window.clearTimeout(timer)
  }, [editor, value])

  return (
    <div>
      <Editor tinymceScriptSrc={TINYMCE_SCRIPT_SRC} licenseKey="gpl" disabled={disabled} init={init} />
      {maxLength ? <CharacterCounter length={(value ?? '').length} max={maxLength} /> : null}
    </div>
  )
}
