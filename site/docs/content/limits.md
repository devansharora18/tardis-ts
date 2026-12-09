---
title: Limits
description: Every current gap, what it breaks, and the workaround.
group: Reference
order: 1
---

# Limits

This page lists every current gap, what it breaks, and the workaround.

Source: `docs/AUDIT.md`. The list does not claim a missing feature as working.

## Lists

**Gap:** Dynamic arrays rebuild their children. Keyed reconciliation is missing.

**Effect:** Reordering can lose focus, caret, scroll, and local state.

**Workaround:** Lift editable state into signals outside the list. Keep list rows stateless.

## Layout measurement

**Gap:** The runtime cannot ask a host for a measured size.

**Effect:** `ScrollView` needs `contentHeight`. `VirtualList` needs a fixed `rowHeight`. Auto-height text and content-sized overlays are blocked.

**Workaround:** Set explicit sizes. Keep row heights fixed. Estimate page height on native.

## Plain text input

**Gap:** `TextField` has no pointer caret, undo/redo, or visual-line up/down.

**Effect:** Click-to-place caret works in `RichTextEditor` only. Multiline up/down follows newline lines, not wrapped lines.

**Workaround:** Use `RichTextEditor` for click-to-caret rich text. Use `onCaretChange` and explicit keyboard handlers for custom behavior.

## Unicode and IME

**Gap:** Grapheme clusters are partial. Bidi caret logic is left-to-right. The rich editor ignores IME preedit.

**Effect:** Combining marks, ZWJ emoji, Arabic, and Hebrew can split or place the caret on the wrong side. Native rich text shows no preedit.

**Workaround:** Keep editing simple for those scripts. Use `TextField` for IME input.

## Mixed inline text

**Gap:** `<p>Hello <strong>world</strong></p>` becomes a row of text nodes.

**Effect:** It wraps at span boundaries, not as one paragraph.

**Workaround:** Use plain text for paragraphs. Use `RichTextEditor` for inline styles.

## Layout features

**Gap:** Flexbox only. No grid, percentage units, sticky, z-index, transforms, shadows, or portals.

**Effect:** Wide tables clip on native. Overlays cannot escape their parent. Cards cannot cast shadows.

**Workaround:** Use rows, fixed widths, and 1px borders. Put overlays inside the viewport. Use `Dialog` for modals.

## Interaction

**Gap:** No animation scheduler, hover/focus-visible styles, pointer capture, context menu, drag/drop, gestures, or horizontal scroll.

**Effect:** Custom drag interactions and wide canvases are limited. Native cannot scroll sideways.

**Workaround:** Use pointer down/move/up with an explicit hit model. Keep canvases inside the viewport. Use `onPointerDown` for drag.

## Dev loop

**Gap:** No HMR or source maps. Devtools are DOM-only.

**Effect:** Native apps restart on change. The native inspector is missing.

**Workaround:** Use `tardis-ts dev` for restart. Use `tardis-ts screenshot --dump` to inspect a native frame.

## Platform

**Gap:** No file dialogs, menus, tray, notifications, multi-window, deep links, or auto-update.

**Effect:** Desktop integration is manual. One window per process.

**Workaround:** Use web file inputs and downloads on web. Use `localStorage` for persistence.

## Rendering

**Gap:** wgpu presents CPU frames. Text and geometry are rasterized on the CPU.

**Effect:** Large text-heavy frames cost CPU. There is no GPU text atlas.

**Workaround:** Use `VirtualList` and clip offscreen content.

## SSR

**Gap:** No streaming or data prefetch. Hydration is a verified remount.

**Effect:** Large pages wait for the full HTML. Server nodes are replaced, not adopted.

**Workaround:** Prefetch data before `renderToString`. Keep the first client render identical.

## Accessibility

**Gap:** AccessKit does not expose text selection or caret ranges. Screen-reader behavior is not tested on macOS or Windows here.

**Effect:** A screen reader cannot track selection in native text.

**Workaround:** Keep controls labelled and use semantic tags. Test on the host.

## Fonts

**Gap:** Native bundles three families: Liberation Sans regular/bold and JetBrains Mono. There is no font loading contract.

**Effect:** App fonts and fallback control are limited.

**Workaround:** Use the bundled families. Do not depend on a custom font on native.

## Testing and platforms

**Gap:** No native text/IME/accessibility E2E, no browser matrix, no macOS/Windows GUI smoke here, no mobile.

**Effect:** Those checks are host-only. Mobile is not supported.

**Workaround:** Run the host commands in `docs/TODO.md`. Test web in Chrome and jsdom.

## See also

- [Audit](https://github.com/devansharora18/tardis-ts/blob/main/docs/AUDIT.md)
- [Status](https://github.com/devansharora18/tardis-ts/blob/main/docs/TODO.md)
- [Roadmap](../concepts/mental-model.md)
