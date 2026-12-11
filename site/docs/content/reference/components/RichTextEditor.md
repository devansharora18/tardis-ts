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

| Name | Type | Default | Meaning |
|---|---|---|---|
| `runs` | `MaybeGetter<RichRun[]>` | — | Styled runs. The caller owns this state. |
| `caret`? | `MaybeGetter<number>` | — | Caret offset in UTF-16 code units. |
| `anchor`? | `MaybeGetter<number>` | — | Selection anchor, or the caret offset for a collapsed selection. |
| `focused`? | `MaybeGetter<boolean>` | — | Draw the caret only while true. |
| `onChange` | `(runs: RichRun[], caret: number, anchor: number) => void` | — | Called with new runs and selection after every edit. |
| `onSelection`? | `((caret: number, anchor: number) => void)` | — | Called when only the selection moves. |
| `onFocus`? | `(() => void)` | — | Focus gained. |
| `onBlur`? | `(() => void)` | — | Focus lost. |
| `onSplit`? | `((offset: number) => void)` | — | Enter pressed; `offset` is the caret. |
| `onMerge`? | `((direction: "back" \| "forward") => void)` | — | Backspace at the start or Delete at the end of a block. |
| `onNavigate`? | `((direction: "up" \| "down" \| "left" \| "right") => void)` | — | Arrow key that leaves the current line. |
| `onCommand`? | `((command: string) => void)` | — | Host command such as `copy` or `paste`. |
| `onUndo`? | `(() => void)` | — | Ctrl/Cmd+Z. |
| `onRedo`? | `(() => void)` | — | Ctrl/Cmd+Shift+Z or Ctrl+Y. |
| `onTab`? | `((event: SceneEvent) => void)` | — | Tab pressed; prevent the default to keep focus. |
| `onNode`? | `((id: number) => void)` | — | Receives the scene id once the node exists, for programmatic focus. |
| `multiline`? | `MaybeGetter<boolean>` | — | Insert a newline instead of splitting the block. |
| `typingStyle`? | `MaybeGetter<Partial<RichRun>>` | — | Style for newly typed text, overriding the run at the caret. |
| `style`? | `MaybeGetter<Style>` | — | Container style. |
| `ariaLabel`? | `MaybeGetter<string>` | — | Accessible name for the editable region. |
| `selectionColor`? | `string` | — | Selection background. |
| `caretColor`? | `string` | — | Caret color. |
| `tabIndex`? | `number` | — | Tab order. |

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
