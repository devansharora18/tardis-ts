---
title: Testing apps
description: Test a Tardis app with bundle + jsdom, native screenshots, and scene dumps.
group: Guides
order: 9
---

# Testing apps

This page tests a Tardis app with a web bundle in jsdom, a native screenshot, and a scene dump.

## Goal

Mount the app in jsdom, click a control, and assert on text. Then confirm the native build renders.

## Web test

```ts
// fragment
import { JSDOM } from 'jsdom'
import { bundleApp } from '@devansharora18/tardis-ts/compiler'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "tardis-test-"))
const bundle = await bundleApp({
  entry: path.resolve("app.tsx"),
  outfile: path.join(dir, "app.js"),
  target: "web",
})
const html = fs.readFileSync(bundle.shell!, "utf8")
const dom = new JSDOM(html, { runScripts: "outside-only", url: "http://localhost/" })
dom.window.eval(fs.readFileSync(bundle.outfile, "utf8"))

const app = dom.window.document.getElementById("app")!
const button = Array.from(app.querySelectorAll<HTMLElement>("[data-tardis-ts]"))
  .find((node) => node.textContent === "Increment")!
button.dispatchEvent(new dom.window.MouseEvent("pointerdown", { bubbles: true }))
button.dispatchEvent(new dom.window.MouseEvent("pointerup", { bubbles: true }))
console.log(app.textContent)
```

`bundleApp` compiles TSX and resolves the scene runtime. `jsdom` runs the web host.
Dispatch `pointerdown` and `pointerup`, not `click`; the web host listens to pointer events.

## Native screenshot

```sh
tardis-ts build app.tsx
tardis-ts screenshot app.tsx -o artifacts/app.png --dump artifacts/app.json
```

Check the PNG exists and is non-empty. Parse the dump to assert on node count or text.

## Build both targets

```sh
tardis-ts build app.tsx --target web
tardis-ts build app.tsx
```

A web build writes `dist/web/app.js` and `dist/web/index.html`. A native build writes `dist/app.js`.

## Limits

- There is no test renderer helper. Use `bundleApp` and jsdom.
- jsdom does not implement canvas. Paint tests need a browser or native screenshot.
- Native screenshots need a display. Use Xvfb on CI.

## See also

- [First app](../start/first-app.md)
- [Native builds](native-builds.md)
- [bundleApp](../reference/api/bundleApp.md)
