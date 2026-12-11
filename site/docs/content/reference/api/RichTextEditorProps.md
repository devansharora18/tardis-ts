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
| `runs` | `MaybeGetter<RichRun[]>` | — |
| `caret`? | `MaybeGetter<number> \| undefined` | — |
| `anchor`? | `MaybeGetter<number> \| undefined` | — |
| `focused`? | `MaybeGetter<boolean> \| undefined` | — |
| `onChange` | `(runs: RichRun[], caret: number, anchor: number) => void` | — |
| `onSelection`? | `((caret: number, anchor: number) => void) \| undefined` | — |
| `onFocus`? | `(() => void) \| undefined` | — |
| `onBlur`? | `(() => void) \| undefined` | — |
| `onSplit`? | `((offset: number) => void) \| undefined` | — |
| `onMerge`? | `((direction: "back" \| "forward") => void) \| undefined` | — |
| `onNavigate`? | `((direction: "up" \| "down" \| "left" \| "right") => void) \| undefined` | — |
| `onCommand`? | `((command: string) => void) \| undefined` | — |
| `onUndo`? | `(() => void) \| undefined` | — |
| `onRedo`? | `(() => void) \| undefined` | — |
| `onTab`? | `((event: SceneEvent) => void) \| undefined` | — |
| `onNode`? | `((id: number) => void) \| undefined` | Receives the scene id once the node exists, for programmatic focus. |
| `multiline`? | `MaybeGetter<boolean> \| undefined` | Insert a newline instead of splitting the block. |
| `typingStyle`? | `MaybeGetter<Partial<RichRun>> \| undefined` | Style for newly typed text, overriding the run at the caret. |
| `style`? | `MaybeGetter<Style> \| undefined` | — |
| `ariaLabel`? | `MaybeGetter<string> \| undefined` | — |
| `selectionColor`? | `string \| undefined` | — |
| `caretColor`? | `string \| undefined` | — |
| `tabIndex`? | `number \| undefined` | — |

## See also

- [API index](index.md)
- [Mental model](../../concepts/mental-model.md)

Source: `src/scene/rich.ts`. Package: `@devansharora18/tardis-ts/scene`.
