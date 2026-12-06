# Editor workspace

This directory is the sample project shown in the Tardis editor example.

- `src/app.tsx` is a real React file.
- `src/window.rs` and `src/lib.rs` are Rust samples.
- Edit a file in the editor and press SAVE to write it back here.

The editor reads this directory through Node's `fs` module. It runs in the
same process as the native window, so there is no IPC to a file server.
