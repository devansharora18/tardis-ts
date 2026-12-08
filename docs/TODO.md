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

# Playwright parity in CI
python3 -m pip install playwright
python3 -m playwright install chromium
npm run parity:todo
```

- Pixel parity is verified in Chromium only. The native screenshot differs by
  ~1.9% for todo and ~1.2% for paint, mostly glyph antialiasing.
- Paint drawing is verified with a mouse/pointer. A real touchscreen drag pass
  is still needed; native save copies the 1920×1080 PNG to the clipboard because
  there is no file dialog. QuickJS PNG export at 1080p takes several seconds;
  a native PNG encoder is the next host-side optimization.
- The React reference is one app (todo). Other examples still need their own
  oracle before claiming parity.
- Physical touch events map to pointer events in the native window, but only a
  real touchscreen pass can confirm gesture timing and scale handling.
