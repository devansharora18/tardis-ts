# Paint

```
app.tsx                    root entry for `/`
pages/paint/main.tsx       the paint page
components/                one component per file
lib/engine.ts              CPU stamp/line rasterizer
lib/png.ts                 PNG encoder
lib/spec.ts                canvas sizes, scale, colors, tools
lib/theme.ts               shell colors
lib/read.ts                unwrap reactive scalar props
```

`app.tsx` is the `/` entry and mounts `pages/paint/main.tsx`. The page owns
state and history; components own layout and input. `lib/` is pure TypeScript
shared with `examples/react-paint-reference`, so both apps paint the same RGBA
surface and emit the same PNG bytes.

The React reference mirrors this tree:

```
examples/react-paint-reference/
  app.tsx
  components/
  pages/paint/main.tsx
```
