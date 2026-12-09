---
title: Events and focus
description: Handle pointer, keyboard, text, IME, focus, and Tab navigation.
group: Concepts
order: 5
---

# Events and focus

This page shows how pointer, keyboard, text, IME, focus, and Tab events work.

## Point

The host sends scene events. The runtime dispatches them to the nearest handler.
Pointer down resolves the handler before focus moves, so a rebuild cannot swallow the press.

## Handlers

Use `onClick` or `onPress` for activation. Use pointer handlers for drag and drawing.

```tsx
// fragment
<button onClick={() => setCount(count + 1)}>Increment</button>
<div onPointerDown={(event) => start(event.x, event.y)} onPointerMove={move} />
```

Supported events: `onClick`, `onDoubleClick`, `onPress`, `onPointerDown`, `onPointerMove`, `onPointerUp`, `onKeyDown`, `onKeyUp`, `onTab`, `onWheel`, `onText`, `onFocus`, `onBlur`.

## Bubbling

An event walks up to the nearest node with a handler.
Click activation also walks to the nearest clickable ancestor.

## Focus

Pointer down focuses the nearest focusable ancestor and fires `onFocus`.
The previous node gets `onBlur`.
Use `focusNode(id)` for explicit focus.

## Tab and traps

Nodes with `tabIndex >= 0` join the tab order. `Tab` and `Shift+Tab` move through them.
`Dialog` traps Tab inside its panel, closes on Escape, and restores the previous focus.

## Text and IME

`TextField` handles text input, selection, clipboard, and IME commit/preview.
The web host uses a hidden textarea for composition. Native sends `text` events from the platform.

## Rules

- Use `onClick` on buttons and links. Do not rely on pointer-only handlers for accessibility.
- Give every interactive control `role`, `tabIndex`, and a label.
- Keep focusable controls out of dynamic arrays that rebuild.
- Use `Dialog` instead of a custom focus trap.

## Common mistakes

Wrong: `onClick` on a `<div>` without `role="button"` or `tabIndex`.

Right: `<div role="button" tabIndex={0} onClick={...}>`.

Wrong: focus an input by querying the DOM on native.

Right: keep the scene id and call `focusNode(id)`.

## See also

- [TextField](../reference/components/TextField.md)
- [Dialog](../reference/components/Dialog.md)
- [Accessibility](../guides/accessibility.md)
