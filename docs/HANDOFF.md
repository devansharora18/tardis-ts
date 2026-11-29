# Handoff — examples UX pass

## State

- Repo `/home/devansharora18/Documents/GitHub/tardisjs`, branch `main`.
- Working tree clean except the harness-managed `AGENTS.md` and `.agents/`;
  do not commit those.
- `CLAUDE.md` mirrors `AGENTS.md`. `docs/UX-AUDIT.md` records this pass,
  item by item, with the test that guards each fix.
- Verified on 2026-11-30: **227 JS tests in 45 files**, `tsc --noEmit`,
  `typecheck:apps`, Rollup build, site build, `cargo fmt --check`,
  clippy (default and `--features wgpu`), `cargo test --workspace`.
- All 16 examples: zero console errors, zero horizontal overflow at 800×600,
  zero hit targets under 22 px (`/tmp/e2e/report.json`).
- Every control clicked from a fresh page: **284 controls, 0 wrong cursors,
  0 page errors**, 9 deliberately disabled (`/tmp/e2e/buttons/report.json`).

The examples are now interaction-complete for the flows they present. The list
below is what is deliberately left.

## Decisions

Recorded as 111–121 in [DECISIONS.md](DECISIONS.md). The ones a next session
must not undo:

- Components run once. Anything that changes over time needs `dynamic(...)` or
  a getter. Shared shell buttons take getters for `active`/`disabled` (115).
- Never read a signal that changes often while constructing a big subtree: the
  slides show (116) and the chat pane (117) both had remount bugs from that.
- `overflow: auto` is the only scrolling the web host maps; the native host has
  none. Ribbons and boards rely on it (112, 118).

## Open items

- [ ] Native narrow windows still clip ribbons, boards and the grid; the native
      host has no horizontal scroll. Exact commands in [TODO.md](TODO.md).
- [ ] Native screenshots for the eight examples changed here.
- [ ] Calendar month-cell overflow popover, PDF rotation preview, slides canvas
      editing, paint shape tools, native file dialogs — all listed in TODO.md.

## Next command

Run in this session, exit 0, every app `✓`:

```sh
npm run build
for dir in examples/*/; do
  name=$(basename "$dir"); [ -f "$dir/app.tsx" ] || continue
  mkdir -p "/tmp/tardis-web/$name"
  node dist/bin/tardis-ts.js build "$dir/app.tsx" --target web \
    --out "/tmp/tardis-web/$name/app.js"
done
node scripts/e2e/audit.mjs /tmp/tardis-web /tmp/e2e
node scripts/e2e/buttons.mjs /tmp/tardis-web /tmp/e2e/buttons
```

`buttons.mjs` reloads before each click so one click cannot hide the controls
after it. Its `?` marker means "some clicks changed nothing", which needs a
human read: an already-active tab, an OS file chooser and an empty draft are
all expected no-ops.

Screenshots land in `/tmp/e2e/<app>/{wide,narrow}.png`; counts in
`/tmp/e2e/report.json`. Pass app names after the two paths to audit a subset.

## Traps

- The audit needs Playwright from the global npm root
  (`$(npm root -g)/omniroute/node_modules/playwright/index.mjs`) with
  `/usr/bin/google-chrome`. The script resolves that itself.
- The audit binds an ephemeral port; it used to collide on 4353.
- `TextField` is a `div[role=textbox]`: Playwright must `click()` then
  `keyboard.type()`. `.fill()` does nothing.
- Native window screenshots still need
  `env -u WAYLAND_DISPLAY DISPLAY=:90 WINIT_UNIX_BACKEND=x11`.
- Word's page height is measured after a microtask; the native fallback is an
  estimate with 20% headroom (117).
- Paint divides pointer coordinates by the canvas scale; if you change the
  display size, change `point()` with it (119).
