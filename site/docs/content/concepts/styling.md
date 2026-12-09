---
title: Styling
description: Write typed style objects that map to CSS on web and taffy on native.
group: Concepts
order: 4
---

# Styling

This page shows how typed style objects map to CSS and to the native flex layout.

## Point

Styles are objects. The web host maps them to CSS. The native core maps them to taffy.
There is no CSS parser on native and no stylesheet.

## Example

```tsx
// fragment
<div
  style={{
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 16,
    backgroundColor: "#16181d",
    borderRadius: 10,
  }}
>
  <span style={{ color: "#e8e9ec", fontSize: 14 }}>Ready</span>
</div>
```

## Layout model

Flexbox only. Containers default to `flexDirection: "column"`.
Use `flexDirection: "row"` for horizontal layouts.
`gap`, `padding`, `margin`, `flexGrow`, `flexShrink`, `flexWrap`, `alignItems`, and `justifyContent` cover most layouts.

## Web vs native

| Property | Web | Native |
|---|---|---|
| `className` | CSS class | ignored |
| `zIndex` | CSS | ignored |
| `borderStyle` | CSS | ignored |
| `overflowWrap` | CSS | ignored |
| `touchAction`, `userSelect` | CSS | ignored |
| `overflow: "scroll"` | CSS scrolling | clip only |
| `textOverflow: "ellipsis"` | CSS | first-line ellipsis |

Colors accept `#rgb`, `#rrggbb`, and `#rrggbbaa`.

## Rules

- Write inline style objects as the cross-platform baseline.
- Use `className` only for web-only decoration.
- Do not use CSS grid, transforms, shadows, or percentage widths. They are not supported on native.
- Set explicit heights for scroll containers.
- Use `minWidth: 0` on flex children that must shrink.

## Common mistakes

Wrong: `style={{ width: "50%" }}`. Native ignores percentage strings.

Right: use a number and a parent width.

Wrong: `style={{ boxShadow: "0 2px 8px #000" }}`.

Right: use a 1px border.

## See also

- [Rendering](rendering.md)
- [Style reference](../reference/styles.md)
- [Limits](../limits.md)
