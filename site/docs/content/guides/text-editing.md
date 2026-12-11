---
title: Text editing
description: Use TextField for plain input and RichTextEditor for styled runs.
group: Guides
order: 5
---

# Text editing

This page uses `TextField` for plain input and `RichTextEditor` for styled runs.

## Goal

Edit a plain task, then edit styled text with bold and italic commands.

## TextField

```tsx
import '@devansharora18/tardis-ts/web'
import { render, TextField, useState } from '@devansharora18/tardis-ts/scene'

function App() {
  const [task, setTask] = useState("")
  return (
    <main style={{ padding: 32, gap: 12 }}>
      <TextField
        value={task()}
        onChange={setTask}
        placeholder="New task"
        width={320}
      />
      <p>{task}</p>
    </main>
  )
}

render(<App />)
```

`TextField` supports selection, copy/cut/paste, multiline, IME commit, and keyboard navigation.
It is uncontrolled with `defaultValue`, or controlled with `value` and `onChange`.

## Rich text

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

  const mark = (): void => {
    const start = Math.min(anchor(), caret())
    const end = Math.max(anchor(), caret())
    if (start === end) return
    setRuns(applyMark(runs(), start, end, { bold: true }))
  }

  return (
    <main style={{ padding: 32, gap: 12 }}>
      <button onClick={mark}>Bold</button>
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

`RichTextEditor` uses UTF-16 offsets. Runs carry `text`, `bold`, `italic`, `underline`, `family`, `size`, and `color`.

## Variations

- Use `onSplit` and `onMerge` to build a block editor.
- Use `onCommand` for Ctrl/Cmd+B, I, and U.
- Use `onSelection` to keep a toolbar state in sync.

## Limits

- `TextField` has no pointer caret. It also lacks undo and visual-line up/down.
- Native rich text has no cross-block selection, editable tables, links, rich clipboard, or IME preedit.
- Grapheme handling is partial. Complex emoji and combining marks can split.
- Mixed inline text wraps per span.

## See also

- [TextField](../reference/components/TextField.md)
- [RichTextEditor](../reference/components/RichTextEditor.md)
- [Limits](../limits.md)
