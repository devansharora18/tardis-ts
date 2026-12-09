import { useEffect, type SceneNode } from '@devansharora18/tardis-ts/scene'
import { updateHtml } from '../lib/actions'
import { PAGE_WIDTH } from '../lib/model'
import { active, bodySize, margin, setMeasuredPage, spacing } from '../lib/store'
import {
  attachRichEditor,
  detachRichEditor,
  queryFormat,
  richRedo,
  richSelectionChanged,
  richUndo,
} from '../lib/rich'

const STYLE_ID = 'tardis-word-editor-style'
const CSS = `
.tardis-word-editor {
  outline: none;
  min-height: 760px;
  color: #262626;
  font-family: Georgia, 'Times New Roman', serif;
  font-size: inherit;
  line-height: inherit;
  word-wrap: break-word;
  user-select: text;
}
.tardis-word-editor h1 {
  margin: 4px 0 12px;
  font-family: 'Segoe UI', Arial, sans-serif;
  font-size: 34px;
  line-height: 1.15;
  font-weight: 650;
  color: #1b1b1b;
}
.tardis-word-editor h2 {
  margin: 22px 0 8px;
  font-family: 'Segoe UI', Arial, sans-serif;
  font-size: 23px;
  line-height: 1.25;
  font-weight: 650;
  color: #185abd;
}
.tardis-word-editor h3 {
  margin: 16px 0 6px;
  font-family: 'Segoe UI', Arial, sans-serif;
  font-size: 18px;
  line-height: 1.3;
  font-weight: 650;
  color: #201f1e;
}
.tardis-word-editor p { margin: 0 0 10px; }
.tardis-word-editor ul,
.tardis-word-editor ol { margin: 0 0 12px; padding-left: 26px; }
.tardis-word-editor li { margin: 0 0 3px; }
.tardis-word-editor blockquote {
  margin: 10px 0 14px;
  padding: 4px 0 4px 14px;
  border-left: 3px solid #185abd;
  background: #f7f9fc;
  color: #605e5c;
}
.tardis-word-editor blockquote p { margin: 0; }
.tardis-word-editor pre {
  margin: 8px 0 12px;
  padding: 10px 12px;
  border: 1px solid #e1dfdd;
  background: #f8f8f8;
  font-family: 'Courier New', monospace;
  font-size: 12px;
  line-height: 1.5;
  white-space: pre-wrap;
}
.tardis-word-editor code {
  padding: 1px 3px;
  background: #f3f2f1;
  color: #8b1e3f;
  font-family: 'Courier New', monospace;
  font-size: 0.9em;
}
.tardis-word-editor pre code { padding: 0; background: transparent; color: #24292f; }
.tardis-word-editor table {
  width: 100%;
  margin: 8px 0 14px;
  border-collapse: collapse;
  font-size: 12.5px;
}
.tardis-word-editor th,
.tardis-word-editor td {
  border: 1px solid #d2d0ce;
  padding: 5px 7px;
  text-align: left;
  vertical-align: top;
}
.tardis-word-editor th { background: #faf9f8; font-weight: 650; }
.tardis-word-editor hr {
  border: 0;
  border-top: 1px solid #d2d0ce;
  margin: 18px 0;
}
.tardis-word-editor a { color: #185abd; text-decoration: underline; }
`
const raf = (fn: () => void): number => {
  if (typeof requestAnimationFrame === 'function') return requestAnimationFrame(fn)
  queueMicrotask(fn)
  return 0
}
const cancelRaf = (id: number): void => {
  if (id > 0 && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(id)
}
function ensureStyles(): void {
  if (document.getElementById(STYLE_ID)) return
  const style = document.createElement('style')
  style.id = STYLE_ID
  style.textContent = CSS
  document.head.appendChild(style)
}
export function RichEditor(): SceneNode {
  const host = (
    <div
      role="document"
      aria-label="Document page"
      style={() => ({
        width: PAGE_WIDTH,
        minHeight: 860,
        padding: margin(),
        backgroundColor: '#ffffff',
        borderWidth: 1,
        borderColor: '#d2d0ce',
        fontFamily: 'Georgia, serif',
        fontSize: bodySize(),
        lineHeight: Math.round(bodySize() * 1.5 * spacing()),
        color: '#262626',
      })}
    />
  )
  useEffect(() => {
    if (typeof document === 'undefined') return
    ensureStyles()
    let cleanup: (() => void) | null = null
    let frame = raf(() => {
      const element = document.querySelector<HTMLElement>(`[data-tardis-ts="${host.id}"]`)
      if (!element) return
      const editor = document.createElement('div')
      editor.className = 'tardis-word-editor'
      editor.contentEditable = 'true'
      editor.spellcheck = true
      editor.setAttribute('role', 'textbox')
      editor.setAttribute('aria-label', 'Document editor')
      editor.setAttribute('aria-multiline', 'true')
      editor.innerHTML = active().html
      element.appendChild(editor)
      let measureFrame = 0
      const measure = (): void => {
        cancelRaf(measureFrame)
        measureFrame = raf(() => {
          setMeasuredPage(Math.max(760, element.offsetHeight))
        })
      }
      const onInput = (): void => {
        updateHtml(editor.innerHTML)
        measure()
      }
      // WebKitGTK does not run the browser default for Ctrl+Z inside this
      // host, so route the editor shortcuts through the same execCommand path
      // as the ribbon buttons.
      const onKeyDown = (event: KeyboardEvent): void => {
        if (!(event.ctrlKey || event.metaKey)) return
        const key = event.key.toLowerCase()
        if (key === 'z') {
          event.preventDefault()
          if (event.shiftKey) richRedo()
          else richUndo()
        } else if (key === 'y') {
          event.preventDefault()
          richRedo()
        }
      }
      const onSelection = (): void => {
        richSelectionChanged()
      }
      const onKey = (): void => {
        measure()
      }
      editor.addEventListener('input', onInput)
      editor.addEventListener('keydown', onKeyDown)
      editor.addEventListener('keyup', onKey)
      editor.addEventListener('mouseup', onSelection)
      document.addEventListener('selectionchange', onSelection)
      const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure)
      observer?.observe(element)
      attachRichEditor(editor, () => {
        updateHtml(editor.innerHTML)
        measure()
      })
      measure()
      queryFormat()
      cleanup = () => {
        cancelRaf(measureFrame)
        observer?.disconnect()
        editor.removeEventListener('input', onInput)
        editor.removeEventListener('keydown', onKeyDown)
        editor.removeEventListener('keyup', onKey)
        editor.removeEventListener('mouseup', onSelection)
        document.removeEventListener('selectionchange', onSelection)
        detachRichEditor(editor)
        editor.remove()
      }
    })
    return () => {
      cancelRaf(frame)
      cleanup?.()
    }
  }, [])
  return host
}
