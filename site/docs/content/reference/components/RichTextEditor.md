---
title: RichTextEditor
description: Edit styled text runs with a caret and selection.
group: Components
order: 21
---

# RichTextEditor

This page edits styled text runs with a caret and selection.

## Signature

```ts
RichTextEditor(props: RichTextEditorProps): SceneNode
```

## Parameters

| Name | Type | Meaning |
|---|---|---|
| `runs` | `MaybeGetter<RichRun[]>` | The text and styles. |
| `caret`, `anchor` | `MaybeGetter<number>` | UTF-16 selection offsets. |
| `focused` | `MaybeGetter<boolean>` | Controlled focus. |
| `onChange` | `(runs, caret, anchor) => void` | Edits and selection. |
| `onSelection` | `(caret, anchor) => void` | Selection-only changes. |
| `onSplit`, `onMerge` | `(offset)`, `(direction)` | Block split and merge. |
| `onNavigate` | `(direction) => void` | Cross-block arrows. |
| `onCommand` | `(command) => void` | Ctrl/Cmd+B, I, U. |
| `onUndo`, `onRedo` | `() => void` | Undo and redo requests. |
| `typingStyle` | `MaybeGetter<Partial<RichRun>>` | Style for new text. |
| `ariaLabel` | `MaybeGetter<string>` | Accessible name. |

## Returns

A scene node backed by a rich text node on native and a text surface on web.

## Example

```tsx
import '@devansharora18/tardis-ts/web'
import {
  applyMark,
  render,
  RichTextEditor,
  runsText,
  useState,
  type RichRun,
} from '@devansharora18/tardis-ts/scene'

function App() {
  const [runs, setRuns] = useState<RichRun[]>([{ text: "Hello" }])
  const [caret, setCaret] = useState(0)
  const [anchor, setAnchor] = useState(0)

  const bold = (): void => {
    const start = Math.min(anchor(), caret())
    const end = Math.max(anchor(), caret())
    if (start === end) return
    setRuns(applyMark(runs(), start, end, { bold: true }))
  }

  return (
    <main style={{ padding: 32, gap: 12 }}>
      <button onClick={bold}>Bold</button>
      <RichTextEditor
        runs={runs}
        caret={caret}
        anchor={anchor}
        onChange={(next, nextCaret, nextAnchor) => {
          setRuns(next)
          setCaret(nextCaret)
          setAnchor(nextAnchor)
        }}
        ariaLabel="Note"
      />
      <p>{runsText(runs())}</p>
    </main>
  )
}

render(<App />)
```

## Behaviour

Runs are a flat list. Offsets are UTF-16 code units. The editor keeps the caret and anchor and calls `onChange` with both.
Formatting commands apply to the selection, or to the word at a collapsed caret.

## Native vs web

Native shapes the whole run list as one paragraph and paints selection and caret.
Web uses the browser text surface for editing.
Native limits: selection is per block, tables are read-only, links are not editable, clipboard is plain text, IME preedit is not drawn.

## Mistakes

Wrong: `onChange={setRuns}` loses caret and anchor. Right: store all three.

Wrong: expect cross-block selection. Right: split the document into blocks and track the active block.

## See also

- [Text editing](../../guides/text-editing.md)
- [RichRun](../api/RichRun.md)
