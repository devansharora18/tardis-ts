---
title: Style reference
description: Every style property, its web mapping, and its native behavior.
group: Reference
order: 2
---

# Style reference

This page lists every style property, its web mapping, and its native behavior.

Styles are objects. There is no CSS parser on native.

`Style` is `Record<string, unknown>`, so TypeScript does not reject unknown keys.
A key that is not in the tables below is ignored by both hosts.

## Numbers and units

Numbers are points. Pixel properties append `px` on web. Unitless properties stay numbers.
Colors accept `#rgb`, `#rrggbb`, and `#rrggbbaa`.

## Layout

| Property | Web | Native |
|---|---|---|
| `width`, `height`, `minWidth`, `maxWidth`, `minHeight`, `maxHeight` | CSS size | taffy size |
| `padding`, `paddingTop`, `paddingRight`, `paddingBottom`, `paddingLeft` | CSS with px | taffy edges, clamped to 0 |
| `margin`, `marginTop`, `marginRight`, `marginBottom`, `marginLeft` | CSS with px | taffy edges, signed |
| `flexDirection` | `row`, `row-reverse`, `column`, `column-reverse` | same |
| `justifyContent` | `flex-start`, `flex-end`, `center`, `space-between`, `space-around`, `space-evenly` | same; `start`/`end` aliases |
| `alignItems`, `alignSelf` | `stretch`, `flex-start`, `flex-end`, `center`, `baseline` | same; `start`/`end` aliases |
| `gap` | CSS gap | taffy gap |
| `flexGrow`, `flexShrink`, `flexBasis`, `flexWrap` | CSS | taffy |
| `position` | `relative`, `absolute` | `relative`, `absolute` |
| `top`, `right`, `bottom`, `left` | CSS inset | taffy inset |
| `display` | `flex`, `none`, or another CSS value | `none` removes layout |

## Paint

| Property | Web | Native |
|---|---|---|
| `backgroundColor`, `color`, `borderColor` | CSS color | tiny-skia color |
| `borderRadius` | CSS radius | rounded rectangle |
| `borderWidth` | CSS width | rounded rectangle stroke |
| `borderStyle` | CSS border style | ignored |
| `opacity` | CSS opacity | paint opacity |
| `overflow` | `visible`, `hidden`, `scroll`, `auto` | clip for `hidden`, `scroll`, `auto`; no scrolling |
| `zIndex` | CSS z-index | ignored |

## Text

| Property | Web | Native |
|---|---|---|
| `fontSize`, `lineHeight` | CSS with px | cosmic-text metrics |
| `fontWeight` | CSS number | cosmic-text weight |
| `fontStyle` | `normal`, `italic` | cosmic-text style |
| `fontFamily` | CSS family | bundled family mapping |
| `textAlign` | `left`, `center`, `right` | same |
| `whiteSpace` | `normal`, `nowrap` | same |
| `textOverflow` | `clip`, `ellipsis` | first-line ellipsis |
| `overflowWrap` | CSS | ignored |

## Web-only

`className`, `zIndex`, `borderStyle`, `overflowWrap`, `touchAction`, `userSelect`.

`pointerEvents: "none"` affects native hit testing and web CSS. Other pointer properties are ignored on native.

## Example

```tsx
const card = {
  padding: 16,
  gap: 8,
  backgroundColor: "#16181d",
  borderWidth: 1,
  borderColor: "#2a2d35",
  borderRadius: 10,
}
```

## Mistakes

Wrong: `width: "50%"`

Right: `width: 320`

Wrong: `boxShadow: "0 2px 8px #000"`

Right: `borderWidth: 1, borderColor: "#2a2d35"`

Wrong: `overflow: "scroll"` on native and expect scrolling.

Right: `ScrollView` with `height` and `contentHeight`.

## See also

- [Styling](../concepts/styling.md)
- [Limits](../limits.md)
