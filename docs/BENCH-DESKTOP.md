# Desktop benchmark — Tardis side

`node scripts/bench-desktop.mjs` spawns the desktop runner on
`bench/desktop/app.mjs`, waits for the 1k-row React app to render, captures a
PNG and records peak `VmRSS` from `/proc/<pid>/status`.

## Result on this host

| App | Rows | Startup to capture | Peak RSS | PNG |
|---|---|---|---|---|
| Tardis (`bin/tardis.mjs`) | 1000 | **526.2 ms** | **125.3 MB** | 303 KB |

This includes Node startup, the napi addon, winit window creation, Stylo/Taffy
layout, React mount, Vello CPU paint and PNG encoding. It is a first-party
baseline, not the M4 comparison.

## What is still missing for M4

- The same app packaged and run on **Electron** and **Tauri**.
- A release installer, not a source-tree runner.
- Cold-start measurement without a warm Node cache.
- A published table with losses included.

Do not claim an Electron/Tauri win from this table. The render benchmark
(`BENCH-RENDER.md`) shows the 1k scroll is 122 fps, but RSS is above the old
60 MB target; Node alone is 51 MB.
