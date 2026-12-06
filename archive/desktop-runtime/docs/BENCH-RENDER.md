# Render benchmark — React → Blitz → Vello CPU

Run:

```sh
node scripts/bench-render.mjs 100
node scripts/bench-render.mjs 1000
```

The script renders a React list through `@tardis/react` and the napi addon. It
reports three phases:

- **full render** — new React tree + layout + paint + PNG.
- **paint only** — repaint the same document; this is the closest analogue to a
  scroll frame.
- **React update + paint** — replace every row's text, then paint.

## Results on this host

| Rows | Full render | Paint only | Scroll | Update + paint | RSS |
|---|---|---|---|---|---|
| 100 | 15.72 ms | 7.06 ms | 7.18 ms | 16.80 ms | 101.8 MB |
| 1000 | 59.23 ms | 8.08 ms | **8.21 ms (122 fps)** | 47.03 ms | 131.9 MB |

Samples are medians of 3–5 runs; the build is the release napi addon.

## Reading

- **Scroll meets the 60 fps gate** for 1k rows: 8.21 ms/frame.
- **A full React update of 1k rows is 47.03 ms (~21 fps)**, and a cold render is
  59.23 ms. Updating every row every frame would miss the gate; a focused list
  update must avoid re-rendering all rows.
- **RSS is 131.9 MB, above the 60 MB stop rule.** This is Node + Blitz + Vello
  CPU; the native reference spike is 19.5 MB and the full-stack native fixture
  is 31.2 MB. The 60 MB gate must be revisited or the host memory reduced before
  claiming it.

These numbers are **not** the Electron/Tauri comparison. They are the internal
baseline for M1/M4 and must be re-run on the benchmark app with a release
installer.

## Memory baseline

The host baseline is already the dominant number:

| State | RSS |
|---|---|
| Empty Node process | 51.0 MB |
| After loading `tardis.node` | 57.1 MB |
| After an empty `NativeDocument` | 65.7 MB |
| 1k-row React document | 131.9 MB |

**The 60 MB stop rule cannot be met with a Node host**: Node alone is 51 MB
before the renderer exists. This is a product decision, not a renderer bug. The
current honest claim is “under 150 MB”, not “under 60 MB”; either revise the
gate or replace the Node host with a lighter runtime (which loses the npm
ecosystem argument).

## Cautions

- PNG encoding is included in all phases; a window presentation path does not
  encode PNG.
- `renderPng` resolves style/layout before painting; a real scroll loop can
  reuse the resolved document.
- The benchmark uses a fresh 1k-row component, not a virtualized list.
