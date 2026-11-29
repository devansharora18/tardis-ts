# UX audit — examples v2

Method: every example built for web, loaded in Chrome 155 via
`scripts/e2e/audit.mjs` at 1280×800 and 800×600, screenshotted, and measured
for console errors, horizontal overflow, clipped text, hit targets under
22 px, and text under 10 px. Interactive flows were then driven with
Playwright and jsdom tests.

Result after the pass: **all 16 apps render with zero console/page errors,
zero horizontal overflow at 800×600, zero hit targets under 22 px, and no
clipped text.** `/tmp/e2e/report.json` holds the raw counts.

## Shipped

| Was | Now | Guarded by |
|---|---|---|
| Contacts could be emptied into a stale card and an `undefined` deref | Explicit empty state; detail panes follow the list and the search | `test/examples/contacts-state.test.ts` |
| Calculator Enter ran the focused key *and* equals (`7+2` → `7+27`) | Enter always evaluates; Space presses the focused key | `test/examples/calculator-keys.test.ts` |
| Slides present mode ignored arrows (nothing focused) and remounted per key | The show focuses itself; the counter and canvas update in their own scopes | `test/examples/slides-present.test.ts` |
| Calendar “Upcoming” rows drew a 2 px tag border, reading as errors | Neutral row with a coloured left bar | screenshots |
| PDF active page used the danger red as a selection outline | Blue selection, blue primary action; red left for brand | screenshots |
| A drag released outside the window stayed pressed | `pointercancel` and window `blur` end the drag | `test/web/dom.test.ts` |
| Paint's undo counter never changed (plain arrays) | `historyVersion` signal drives it | `test/examples/paint-history.test.ts` |
| Spreadsheet cells could not be typed into | In-place editor: type or F2, Enter/Tab commit, Escape cancels | `test/examples/spreadsheet-edit.test.ts` |
| Spreadsheet sort left formulas pointing at the old row; `Number('')` sorted blanks first | Relative references shift, blanks go last | `test/examples/spreadsheet-sort.test.ts` |
| Spreadsheet numbers were centred, not right-aligned | `alignItems` drives horizontal alignment | screenshots |
| Long sheet notes were cut at the cell edge | Text spills over empty neighbours (web); the next filled cell stops it | `scripts/e2e/audit.mjs` clipped = 0 |
| Kanban “Board” had no handler and “My cards” only set a status line | Real owner filter with live counts | `test/examples/kanban-filter.test.ts` |
| Toggle buttons kept the style from mount | `active`/`disabled` accept getters | typecheck + screenshots |
| Word quotes rendered one word per line | Quote is a wrapping row | DOM probe |
| Word's page had no scrollbar and its height was a guess | Visible scrollbar, measured page height on web | Chrome probe |
| Word formatting needed two clicks | Opens source, focuses it and inserts in one click | `test/examples/word-format.test.ts` |
| Chat dropped composer focus on every send | Transcript and Send button are separate scopes; transcript measured | `test/examples/chat-composer.test.ts` |
| Chat auto-scroll estimated height from character count | Measured transcript height | Chrome probe |
| Forms never moved the caret after a failed submit | First invalid field takes focus | `test/examples/forms-focus.test.ts` |
| Calendar month columns collapsed under a long event title (15 px wide at 800×600) | Equal columns, ellipsis on wide cells, coloured dots instead of titles below 1000 px | `scripts/e2e/audit.mjs` small = 0 |
| Calendar accepted any time string | 24-hour validation, inline error, all-day events | `test/examples/calendar-time.test.ts` |
| Weather errors were invisible (banner read once at mount) | `role="alert"` banner with Retry; last forecast kept | `test/examples/weather-error.test.ts` |
| Five apps overflowed at 800×600 (+42 to +322 px) | Forms stack, board columns scroll, paint canvas scales, sheet/word ribbons scroll, word nav collapses | `scripts/e2e/audit.mjs` overflow = 0 |
| Every web tab said “Tardis TS app” | Each app names its tab | Chrome probe |
| Commands as small as 9×20 px | Every control is at least 22×22 | `scripts/e2e/audit.mjs` small = 0 |
| Buttons showed the text caret instead of a pointer | Interactive roles get `pointer` (grid cells `cell`, text fields `text`, disabled controls `default`) | `test/web/cursor.test.ts`, `scripts/e2e/buttons.mjs` wrong-cursor = 0 |
| Word **Find** and Sheet **Find**/**Merge & center** were disabled stubs | Removed; they did nothing and a dead control is worse than a narrower ribbon | `scripts/e2e/buttons.mjs` disabled = 0 |
| Counter's card **Reset** and Slides **Move up/down** silently did nothing at the ends | Reset reports in the status bar; the move commands disable at the first and last slide | `scripts/e2e/buttons.mjs` no-change = 0 |
| Send in Chat with no endpoint POSTed to the page and logged a 404 | `complete()` refuses an empty endpoint before fetching | `test/examples/weather-chat.test.ts` |

## Still open

Native-only limits, logged in [TODO.md](TODO.md): no horizontal scrolling in
the native host (ribbons, grids and boards clip below ~1000 px there), the
Word page height and the paint canvas scale rely on `window.innerWidth`, and
`zIndex` maps on web only.

Deliberate non-goals: calendar `+N` overflow popover, PDF rotation preview,
slide text editing on the canvas, paint shape/fill tools, native file dialogs,
IME and multiline selection in `TextField`.

## Baseline before the pass

| Severity | Count |
|---|---|
| P1 | 10 |
| P2 | 14 |
| P3 | 5 |

The original defect list is in git history (`docs/UX-AUDIT.md` at `ae5dc42`).
