# TODO


These need hardware or a desktop session this environment does not have.

```sh
# macOS / Windows native window
npm ci
npm run build
cargo build --release --manifest-path native/Cargo.toml
node dist/bin/tardis-ts.js run examples/react-todo/app.tsx
# verify: window opens, typing/IME works, resize/scale relayouts

# Real window-manager resize
node dist/bin/tardis-ts.js dev examples/paint/app.tsx --width 800 --height 600
# drag the window edge to 1200x800; verify the frame, stage and canvas reflow

# Real touchscreen
node dist/bin/tardis-ts.js run examples/react-todo/app.tsx
# verify: tap filter, checkbox, delete, field, Add

# Safari / Firefox web host
node dist/bin/tardis-ts.js build examples/react-todo/app.tsx --target web
node dist/bin/tardis-ts.js preview
# verify the same scenario as `npm run parity:todo`

# Native spreadsheet
node dist/bin/tardis-ts.js run examples/spreadsheet/app.tsx --width 800 --height 600
# verify: ribbon wraps to two rows, status bar is visible, double-click edits,
# wheel scrolls the 100k rows, and the ten columns fill the window

# Word desktop (native rich-text engine)
npm run build:native
node dist/bin/tardis-ts.js run examples/word/app.tsx
# verify: click mid-paragraph and type; drag-select and apply bold/color;
# Enter splits, Backspace at the new block start merges, Ctrl+Z/Y works
# `--webview` (after build:native:webview) opens the web fallback

# Playwright parity and spreadsheet e2e in CI
python3 -m pip install playwright
python3 -m playwright install chromium
npm run parity:todo
npm run e2e:sheet
npm run e2e:word
```

- Pixel parity is verified in Chromium only. The native screenshot differs by
  ~1.9% for todo and ~1.2% for paint, mostly glyph antialiasing.
- Paint drawing is verified with a mouse/pointer. A real touchscreen drag pass
  is still needed; native save copies the 1920×1080 PNG to the clipboard because
  there is no file dialog. QuickJS PNG export at 1080p takes several seconds;
  a native PNG encoder is the next host-side optimization.
- The React reference is one app (todo). Other examples still need their own
  oracle before claiming parity.
- The spreadsheet browser pass is Chromium-only. Native spreadsheet CSV export
  writes the clipboard because the host has no download dialog; native
  double-click is verified by mouse, not by a real touch double-tap.
- Native text shaping has regular and bold faces only; the spreadsheet's Italic
  button is web-only until italic Liberation faces are bundled and mapped.
- Word desktop uses the native rich-text engine (ADR 0008): inline runs,
  click-to-caret, painted selection/caret, keyboard editing, split/merge, and
  selection-level marks. Native limits: selection is per block, table cells are
  read-only, the clipboard is plain text, and IME composition is committed on
  completion without a preedit overlay. Native has no file dialog, so Word
  export falls back to the clipboard and links report their URL instead of
  opening a browser. `--webview` keeps the browser editor as a fallback host.
- Physical touch events map to pointer events in the native window, but only a
  real touchscreen pass can confirm gesture timing and scale handling.

## RUN ON HOST

- Word native input: run `npm run build:native` then
  `node dist/bin/tardis-ts.js run examples/word/app.tsx` on the real desktop.
  Confirm drag-selection timing, a full keyboard pass (arrows, Home/End,
  Backspace/Delete, Enter, Ctrl+A/Z/Y/C/X/V), and IME composition on the real
  input method. The Xvfb pass verifies rendering, click-to-caret, selection,
  split/merge, and formatting.

## RUN ON HOST — docs

These checks need a host this environment does not provide.

```sh
# Browser matrix: Safari and Firefox
npm run site:build
python3 -m http.server 4173 --directory site/dist
# open http://localhost:4173/docs/ in Safari and Firefox
# verify navigation, search, code copy, and no console errors

# Screen reader: VoiceOver or NVDA
# open http://localhost:4173/docs/reference/api/TextField.md and read the page

# macOS and Windows docs screenshots
npm run docs:shots
# inspect site/dist/docs/screenshots/*.png on the host display scale

# Real external-agent eval
npm run docs:eval
# run the 10 tasks in scripts/docs/agent-eval/tasks with an agent that has
# only AGENTS.md and docs/llms-full.txt, then record the result in docs/ai/EVAL.md
```

## Docs checks that need a host

`npm run docs:check` now builds every docs snippet for web and native and renders
35 of them. It needs the native binary for the current platform and takes about
five minutes.

```sh
npm run docs:check
```

Re-run `npm run docs:shots` on macOS and Windows before a release; the committed
screenshots use the Linux font stack.
