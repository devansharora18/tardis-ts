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
| `id`? | `MaybeGetter<string>` | — | Element id, also used by `label for`. |
| `value`? | `MaybeGetter<string>` | `''` | Controlled value. |
| `defaultValue`? | `MaybeGetter<string>` | `""` | Initial value when uncontrolled. |
| `onChange`? | `((value: string) => void)` | — | Called on every edit. |
| `placeholder`? | `MaybeGetter<string>` | `'Text field'` | Empty-state text. |
| `ariaLabel`? | `MaybeGetter<string>` | — | Accessible name. |
| `width`? | `MaybeGetter<number>` | `200` | Field width. |
| `fontFamily`? | `MaybeGetter<string>` | `undefined` | Font family override. |
| `tabInserts`? | `MaybeGetter<boolean>` | `false` | Insert a tab character instead of moving focus. |
| `autoIndent`? | `MaybeGetter<boolean>` | `false` | Keep the previous line's indentation after Enter. |
| `wrap`? | `MaybeGetter<boolean>` | `true` | Wrap long lines instead of scrolling horizontally. |
| `onCaretChange`? | `((offset: number) => void)` | — | Called when the caret or selection moves. |
| `onKeyDown`? | `((event: SceneEvent) => void)` | — | Called before the field handles a key. |
| `onTab`? | `((event: SceneEvent) => void)` | — | Runs before Tab moves focus; set defaultPrevented to keep focus here. |
| `highlightLine`? | `((line: string, index: number) => TextToken[] \| undefined)` | — | Return tokens to color one rendered line. |
| `lineStyle`? | `((index: number) => Record<string, unknown> \| undefined)` | — | Return a style for one rendered line. |
| `disabled`? | `MaybeGetter<boolean>` | `false` | Block edits and focus. |
| `multiline`? | `MaybeGetter<boolean>` | `false` | Enable newlines. |
| `rows`? | `MaybeGetter<number>` | `1` | Minimum visible rows. |
| `onSubmit`? | `(() => void)` | — | Enter or Ctrl/Cmd+Enter. |
| `onBlur`? | `(() => void)` | — | Focus changes. |
| `onFocus`? | `(() => void)` | — | Focus changes. |
| `caretOnFocus`? | `MaybeGetter<"start" \| "end" \| "select">` | `"end"` | Caret placement on focus. |
| `backgroundColor`? | `MaybeGetter<string>` | `''` | Theme overrides. Defaults preserve the original dark field. |
| `color`? | `MaybeGetter<string>` | `'#ededed'` | Text color. |
| `placeholderColor`? | `MaybeGetter<string>` | `'#666666'` | Placeholder color. |
| `selectionColor`? | `MaybeGetter<string>` | `SELECTION_COLOR` | Selection background. |
| `caretColor`? | `MaybeGetter<string>` | `CARET_COLOR` | Caret color. |
| `borderColor`? | `MaybeGetter<string>` | `'transparent'` | Border color; `transparent` by default. |
| `borderWidth`? | `MaybeGetter<number>` | `0` | Border width in points. |
| `borderRadius`? | `MaybeGetter<number>` | `8` | Corner radius in points. |
| `fontSize`? | `MaybeGetter<number>` | `14` | Font size in points. |
| `fontWeight`? | `MaybeGetter<number>` | `400` | Font weight. |
| `fontStyle`? | `MaybeGetter<"normal" \| "italic">` | `'normal'` | Font style. |
| `textAlign`? | `MaybeGetter<"left" \| "right" \| "center">` | `'left'` | Horizontal text alignment. |
| `lineHeight`? | `MaybeGetter<number>` | `LINE_HEIGHT` | Line height in points. |
| `padding`? | `MaybeGetter<number>` | `8` | Inner padding in points. |
| `height`? | `MaybeGetter<number>` | `undefined` | Exact container height. Useful for dense grid cells. |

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
        value={task()}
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
