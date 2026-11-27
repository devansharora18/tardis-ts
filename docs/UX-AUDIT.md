# UX audit — examples v2

Method: every example built for web, loaded in Chrome 155 via
`scripts/e2e/audit.mjs` at 1280×800 and 800×600, screenshotted, and measured
for console errors, horizontal overflow, clipped text, hit targets under
22 px, and text under 10 px. Interactive flows were then driven with
Playwright. Screenshots: `/tmp/e2e/<app>/{wide,narrow}.png`.

Baseline: **zero console and page errors** in all 16 apps on both viewports.
The mechanical defects are layout and interaction, not runtime.

## Summary

| Severity | Count | Definition |
|---|---|---|
| P1 | 10 | wrong, crashy, or unreachable |
| P2 | 14 | real, not catastrophic |
| P3 | 5 | polish and parity |

## P1 — must fix

| # | App | Defect | Evidence |
|---|---|---|---|
| 1 | Contacts | Delete every contact → stale card, later `undefined` deref | `active()` returns `contacts()[0]!` |
| 2 | Calculator | Enter in a key button double-evaluates: `7` + `+2` → `7+27` | key activation + root `onKeyDown` both fire |
| 3 | Slides | Present mode ignores arrow keys; active element is BODY | presentation root has `tabIndex`, never focused |
| 4 | Calendar | Upcoming rows draw a 2 px tag-coloured border on all sides → read as errors | `CalendarPane`, `borderWidth: 2` |
| 5 | PDF | Active page outlined in `accents.access` (danger red) | `PageList`; status bar is also danger red |
| 6 | Paint / Sheet | Release pointer off-canvas leaves the stroke/range active | `onPointerUp` only on the image |
| 7 | Sheet | Typing into a selected cell does nothing | only the formula bar is editable |
| 8 | Kanban | “Board” has no handler; “My cards” only sets a status line | dead controls |
| 9 | Word | Page content below the fold has no scrollbar | `ScrollView showScrollbar: false`, 760 px page in ~580 px |
| 10 | Forms, Kanban, Paint, Sheet, Word | Fixed widths clip at 800×600: +42, +214, +204, +322, +69 px | `audit.mjs` `overflowX` |

## P2 — real

11. Sheet long notes clip at the cell edge (`A13` note, 245 px text in 74 px).
12. Sheet sort moves rows without rewriting relative formula references.
13. Word formatting buttons open the source pane and may need a second click.
14. Chat composer loses focus after each send (remounted by `dynamic`).
15. Chat auto-scroll is estimated from character count.
16. Forms error summary does not focus the first bad field.
17. Calendar `Event time` accepts any string.
18. Calendar month cells clip at two events with a bare “+N”.
19. Slides text is inspector-only; no thumbnail reorder.
20. PDF rotation changes the badge only; annotation is page-scoped silently.
21. Paint has no shapes, fill, selection, or canvas resize.
22. Image viewer open is web-only; native shows a status only.
23. Weather has no retry/cancel; panels clip when narrow.
24. Counter card clips at 800×600 under the status bar.

## P3 — polish

25. Native and web fonts differ (Liberation vs system stack).
26. Unicode glyph icons (⌕ ⚙ ▶ ◐ ◉ ◢) render inconsistently across hosts.
27. Native 1 px layout epsilon — keep it.
28. 10–12 px headers and status bars; icon-only targets 9–17 px wide
    (Sheet **Bold** 9×20, Word **bold** 9×20, Editor tab close 17×22,
    Kanban **+** 16×22, Calendar delete 11×26).
29. Generic web shell `<title>` — all 16 apps ship `Tardis TS app`.

## Fix order

1. The five crash/obvious P1s: contacts empty state, calculator Enter, slides
   focus, calendar row border, PDF selection colour.
2. Pointer release at the root (Paint + Sheet).
3. Sheet in-cell editing; Kanban dead controls; Word scrollbar.
4. Responsive pass for the five overflowing apps plus the clipped side panels
   (Directory, Contacts, Slides, PDF).
5. Chat focus, Forms error focus, Calendar validation, Sheet note overflow.
6. Hit targets, fonts, per-app page titles.
7. Full matrix, docs, handoff.

## Non-goals

- Native file dialogs (Word/Paint/Photos import-export stay web-only).
- PDF.js parity on native.
- IME, selection, and multiline text in the framework's `TextField`.
- Redesigning the shared office shell's visual language.
