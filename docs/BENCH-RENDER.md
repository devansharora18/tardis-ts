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

| Rows | Full render | Paint only | Update + paint | RSS |
|---|---|---|---|---|
| 100 | 16.19 ms | 7.44 ms | 14.24 ms | 92.4 MB |
| 1000 | 66.90 ms | **6.91 ms (145 fps)** | 41.91 ms | 132.2 MB |

Samples are medians of 3–5 runs; the build is the release napi addon.

## Reading

- **Paint-only meets the 60 fps gate** for 1k rows: 6.91 ms/frame. Scrolling
  should repaint without rebuilding the React tree.
- **A full React update of 1k rows is 41.91 ms (~24 fps)**, and a cold render is
  66.9 ms. Updating every visible row every frame would miss the gate; a focused
  list update must avoid re-rendering all rows.
- **RSS is 132.2 MB, above the 60 MB stop rule.** This is Node + Blitz + Vello
  CPU; the native reference spike is 19.5 MB and the full-stack native fixture
  is 31.2 MB. The 60 MB gate must be revisited or the host memory reduced before
  claiming it.

These numbers are **not** the Electron/Tauri comparison. They are the internal
baseline for M1/M4 and must be re-run on the benchmark app with a release
installer.

## Cautions

- PNG encoding is included in all phases; a window presentation path does not
  encode PNG.
- `renderPng` resolves style/layout before painting; a real scroll loop can
  reuse the resolved document.
- The benchmark uses a fresh 1k-row component, not a virtualized list.
