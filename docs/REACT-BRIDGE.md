# React ↔ native window bridge

The current split:

- `@tardis/react` runs in Node and mutates a `NativeDocument` through napi.
- `--interactive` runs a native Blitz shell window with real input, but no React.

The gap is a process boundary between Node and the winit event loop.
The next M1 step is closing it.

## Options

| Option | Verdict |
|---|---|
| **A. napi `NativeWindow` with a dedicated winit thread** | **Chosen.** Commands go Node → window thread over a channel; events go back over another channel and are polled by Node. No second process. |
| B. Child process + JSON lines on stdin/stdout | Easier to debug, but doubles the runtime and makes packaging/startup worse. Fallback only. |
| C. Re-render HTML and reload the native window per React update | Loses focus, scroll and input state; rejected. |
| D. Embed Node in Rust | Opposite direction from the chosen napi host; rejected. |

## Thread model

```text
Node main thread                         native window thread
────────────────                         ─────────────────────
NativeWindow: Sender<Command>  ───────▶  winit EventLoop
  createElement(id, tag)                 BaseDocument
  setAttribute(id, …)                    apply command
  appendChild(parent, child)             resolve / paint
  capture()                      ◀──────  Capture reply (PNG)
pollEvent()                    ◀──────  click/scroll/key events
```

- The document lives **only** on the window thread.
- Node never holds a `NodeId`; it uses a stable `u32` handle. Handle `1` is the
  body. Rust maps `u32` → `NodeId`.
- Commands are ordered; the thread applies them in event-loop order.
- `capture()` blocks the Node thread while the window thread paints and encodes
  a PNG; this is test-only. The live window repaints without encoding.
- `pollEvent()` is non-blocking and returns a JSON string; Node parses it.
  Click events carry `{ type:"click", target:<u32> }` and bubble through the
  React host's existing `instanceProps` map.

## Constraints

- Linux-only for the first version: winit's event loop must run on the main
  thread on macOS/Windows. The bridge must move to a main-thread design before
  those platforms.
- `BaseDocument` is not `Send`; it is created inside the window thread and never
  crosses the channel.
- Keyboard/IME events are forwarded as native DOM events for HTML controls;
  React controlled inputs need a separate value/change protocol.
- No GPU surface in this step: `VelloCpuWindowRenderer`/softbuffer keeps the
  bridge testable on Xvfb.

## Acceptance

1. `NativeWindow` constructs a 1280×800 window and accepts
   `createElement`/`setAttribute`/`appendChild`/`capture` from Node.
2. A React clickable component renders in that window; an X11 click toggles
   state and the window repaints.
3. `capture()` returns a PNG whose IHDR is 1280×800.
4. `cargo test`, clippy, the Node tests and the 8/8 reference comparator stay
   green. No Electron/Tauri benchmark claim until this works.
