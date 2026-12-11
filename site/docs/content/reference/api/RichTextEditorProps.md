---
title: RichTextEditorProps
description: `RichTextEditorProps` is exported from `@devansharora18/tardis-ts/scene`.
group: API: scene
order: 10
---

# RichTextEditorProps

`RichTextEditorProps` is exported from `@devansharora18/tardis-ts/scene`.

## Signature

```ts
interface RichTextEditorProps
```

## Members

| Member | Type | Meaning |
|---|---|---|
| `runs` | `MaybeGetter<RichRun[]>` | Styled runs. The caller owns this state. |
| `caret`? | `MaybeGetter<number> \| undefined` | Caret offset in UTF-16 code units. |
| `anchor`? | `MaybeGetter<number> \| undefined` | Selection anchor, or the caret offset for a collapsed selection. |
| `focused`? | `MaybeGetter<boolean> \| undefined` | Draw the caret only while true. |
| `onChange` | `(runs: RichRun[], caret: number, anchor: number) => void` | Called with new runs and selection after every edit. |
| `onSelection`? | `((caret: number, anchor: number) => void) \| undefined` | Called when only the selection moves. |
| `onFocus`? | `(() => void) \| undefined` | Focus gained. |
| `onBlur`? | `(() => void) \| undefined` | Focus lost. |
| `onSplit`? | `((offset: number) => void) \| undefined` | Enter pressed; `offset` is the caret. |
| `onMerge`? | `((direction: "back" \| "forward") => void) \| undefined` | Backspace at the start or Delete at the end of a block. |
| `onNavigate`? | `((direction: "up" \| "down" \| "left" \| "right") => void) \| undefined` | Arrow key that leaves the current line. |
| `onCommand`? | `((command: string) => void) \| undefined` | Host command such as `copy` or `paste`. |
| `onUndo`? | `(() => void) \| undefined` | Ctrl/Cmd+Z. |
| `onRedo`? | `(() => void) \| undefined` | Ctrl/Cmd+Shift+Z or Ctrl+Y. |
| `onTab`? | `((event: SceneEvent) => void) \| undefined` | Tab pressed; prevent the default to keep focus. |
| `onNode`? | `((id: number) => void) \| undefined` | Receives the scene id once the node exists, for programmatic focus. |
| `multiline`? | `MaybeGetter<boolean> \| undefined` | Insert a newline instead of splitting the block. |
| `typingStyle`? | `MaybeGetter<Partial<RichRun>> \| undefined` | Style for newly typed text, overriding the run at the caret. |
| `style`? | `MaybeGetter<Style> \| undefined` | Container style. |
| `ariaLabel`? | `MaybeGetter<string> \| undefined` | Accessible name for the editable region. |
| `selectionColor`? | `string \| undefined` | Selection background. |
| `caretColor`? | `string \| undefined` | Caret color. |
| `tabIndex`? | `number \| undefined` | Tab order. |

## See also

- [API index](index.md)
- [Mental model](../../concepts/mental-model.md)

Source: `src/scene/rich.ts`. Package: `@devansharora18/tardis-ts/scene`.
