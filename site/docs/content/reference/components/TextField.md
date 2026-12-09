---
title: TextField
description: Edit a single-line or multiline plain text value.
group: Components
order: 20
---

# TextField

This page edits a single-line or multiline plain text value.

## Signature

```ts
TextField(props: TextFieldProps): SceneNode
```

## Parameters

| Name | Type | Default | Meaning |
|---|---|---|---|
| `value` | `MaybeGetter<string>` | — | Controlled value. |
| `defaultValue` | `MaybeGetter<string>` | `""` | Initial value when uncontrolled. |
| `onChange` | `(value: string) => void` | — | Called on every edit. |
| `placeholder` | `MaybeGetter<string>` | — | Empty-state text. |
| `ariaLabel` | `MaybeGetter<string>` | — | Accessible name. |
| `width` | `MaybeGetter<number>` | `200` | Field width. |
| `multiline` | `MaybeGetter<boolean>` | `false` | Enable newlines. |
| `rows` | `MaybeGetter<number>` | — | Minimum visible rows. |
| `disabled` | `MaybeGetter<boolean>` | `false` | Block edits and focus. |
| `onSubmit` | `() => void` | — | Enter or Ctrl/Cmd+Enter. |
| `onFocus`, `onBlur` | `() => void` | — | Focus changes. |
| `caretOnFocus` | `MaybeGetter<"start" \| "end" \| "select">` | `"end"` | Caret placement on focus. |
| theme props | colors, borders, font, padding, height | — | Override the dark default. |

## Returns

A scene node. The field manages its own caret and selection.

## Example

```tsx
import '@devansharora18/tardis-ts/web'
import { render, TextField, useState } from '@devansharora18/tardis-ts/scene'

function App() {
  const [task, setTask] = useState("")
  return (
    <main style={{ padding: 32, gap: 12 }}>
      <TextField
        value={task}
        onChange={setTask}
        placeholder="New task"
        ariaLabel="New task"
        width={320}
      />
      <p>{task}</p>
    </main>
  )
}

render(<App />)
```

## Behaviour

`value` is controlled. Without `value`, use `defaultValue` and the field keeps its own string.
`onChange` receives the next string, not an event.
Enter submits a single-line field. In multiline mode Enter inserts a newline and Ctrl/Cmd+Enter submits.
Selection, copy/cut/paste, IME commit, Home/End, and word movement are built in.

## Native vs web

Both hosts edit the same string. Native shapes text with cosmic-text; web uses DOM text.
`TextField` has no pointer caret on either host. Click-to-caret works in `RichTextEditor` only.

## Mistakes

Wrong: `onChange={(event) => setTask(event.target.value)}`. Right: `onChange={setTask}`.

Wrong: expect undo/redo or visual-line up/down. Right: use `RichTextEditor` or add handlers.

## See also

- [Text editing](../../guides/text-editing.md)
- [RichTextEditor](RichTextEditor.md)
