# TODO

## RUN ON HOST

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

# Word desktop (web build in a WebView)
npm run build:native:webview
node dist/bin/tardis-ts.js run examples/word/app.tsx
# verify: click anywhere in a paragraph and type; selection, fonts, colors,
# inline marks, tables, navigation, and the status bar match the web app
# `--native` opens the block editor fallback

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
- Word desktop currently hosts the web bundle in a system WebView while the
  native rich-text engine (ADR 0008) is built. The engine has the static run
  primitive; caret/selection, editing, and Word integration are the next
  milestones. The native `--native` fallback still uses a block editor, so
  font/size/color/marks apply to the active paragraph or heading and native
  table cells are read-only. Native has no file dialog, so Word export falls
  back to the clipboard and links report their URL instead of opening a browser.
- Physical touch events map to pointer events in the native window, but only a
  real touchscreen pass can confirm gesture timing and scale handling.
