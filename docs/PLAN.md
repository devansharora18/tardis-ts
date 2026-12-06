# Plan — M0 completion and M1

## Done

1. html5ever parse through a small `TreeSink` (`2884e62`).
2. Reference pipeline: all eight CSS fixtures at Chrome parity, 0.5 px
   (`ac3945c`, `2cb8ba7`).
3. winit + softbuffer window presenting the same pixmap (`55a1800`).
4. Parley text shaping and Swash glyph raster (`62b8697`).
5. Framework moved to `archive/`; CI is desktop-only.
6. Full-stack `blitz-spike`: real fixture HTML + CSS through Blitz DOM
   (Stylo/Taffy/Parley), Vello CPU paint, winit; 10 tests, sticky patched.
7. Vello GPU headless render via `anyrender_vello` (`--gpu-image`).
8. napi host + `@tardis/react` reconciler: React renders, updates, dispatches
   programmatic clicks and scrolls; 7 Node tests.
9. Native interactive window: `blitz-shell` + Vello CPU handles real
   pointer/keyboard/focus/scroll/IME on `fixtures/css/interactive.html`.
10. Native React window: `NativeWindow` winit-thread bridge; React renders,
    clicks update state, controlled inputs accept typing, capture returns PNG;
    1 Node window test.
11. Desktop runner: `bin/tardis.mjs` + `mount()`, Vite `--dev` TSX loop, smoke
    capture tests.

## Next (ordered)

1. **`create-tardis-desktop` + packaging**.
2. **Vello GPU window** — `VelloWindowRenderer` needs DRI3; Xvfb cannot present.
   Keep the CPU window as fallback.
3. **M1 completion** — focused input, selection, scroll, images; 1k-row list at
   60 fps and RSS < 60 MB.
3. **M2 shell** — scaffold, Vite dev loop, tarball and AppImage are done
   locally; remaining: publish the scaffold and build a system package.
4. **M3 compatibility** — forms, focus, AccessKit over the DOM, published CSS
   table.
5. **M4 benchmark** — five-row comparison and AppImage done; true cold boot
   and system-package sizes remain.
6. **M5 examples** — dashboard, editor shell and docs site landed; the landing page and editor file IO remain.
   Electron while keeping the web/React code; plus a landing page and docs site
   built with Tardis itself.
7. **M6 hardening** — cross-platform packaging, signing and a real-GPU pass.

## Gate values

- Fixture parity: every rect within **0.5 px** of Chrome at 1280×800.
- Full-stack fixture: **0.01 s / 31.2 MB**; reference: 19.5 MB (bundled fonts).
- React 1k-row: **8.21 ms scroll (122 fps)**, 47.03 ms full update, 131.9 MB
  RSS. Desktop comparison: Tardis AppImage **457 ms / 118.7 MB RSS** (10.2 MB), Tauri **461 ms /
  333.3 MB** (11 MB), Electron **775 ms / 613.4 MB** (275 MB)
  on the same app (`BENCH-DESKTOP.md`).
  Scroll passes 60 fps; full update and RSS do not yet. Node alone is 51 MB, so
  the 60 MB gate is impossible with the Node host.
- M1 stop rule: **60 fps** on a 1k-row list and **RSS < 60 MB**, or the HTML/CSS
  claim leaves the v1 pitch.
- One commit per logical change; `cargo test`, clippy, and
  `node scripts/e2e/spike-fixtures.mjs` green before each renderer commit.
