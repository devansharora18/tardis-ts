---
title: Errors
description: Every framework error string, its cause, and its fix.
group: Reference
order: 5
---

# Errors

This page lists every framework error string, its cause, and its fix.

## Anchor index

- [entry-not-found](#entry-not-found)
- [no-app-entry](#no-app-entry)
- [native-runtime-missing](#native-runtime-missing)
- [no-web-build](#no-web-build)
- [port-in-use](#port-in-use)
- [webview-missing](#webview-missing)
- [directory-not-empty](#directory-not-empty)
- [unknown-element](#unknown-element)
- [unsupported-return](#unsupported-return)
- [cannot-mount](#cannot-mount)
- [web-host-no-dom](#web-host-no-dom)
- [hydrate-no-dom](#hydrate-no-dom)
- [hydrate-container](#hydrate-container)
- [hydration-mismatch](#hydration-mismatch)
- [missing-parent](#missing-parent)
- [invalid-style](#invalid-style)
- [scene-runtime-missing](#scene-runtime-missing)
- [web-host-missing](#web-host-missing)
- [native-exit](#native-exit)
- [invalid-flag](#invalid-flag)

## entry-not-found

`tardis-ts: entry not found: <path>`

Cause: the entry path passed to `build` or `bundleApp` does not exist.

Fix: check the path, or omit it and use `app.tsx`, `src/app.tsx`, `index.tsx`, or `src/index.tsx`.

## no-app-entry

`No app entry found. Create app.tsx, or pass a path: tardis-ts build src/main.tsx`

Cause: none of the four default entries exists.

Fix: create `app.tsx` or pass an explicit entry.

## native-runtime-missing

`Native runtime not found.`

Cause: no platform binary and no local cargo build.

Fix: install the optional platform package or run the cargo build command printed by the error.

## no-web-build

`No web build at <dir>. Run "tardis-ts build --target web" first.`

Cause: `tardis-ts preview` ran before a web build.

Fix: run `tardis-ts build --target web`, then `tardis-ts preview`.

## port-in-use

`cannot start the webview server on port <port>: <message>`

Cause: another process owns the port.

Fix: close the process or pass `--port <port>`.

## webview-missing

`This native binary has no webview host. Rebuild it with: npm run build:native:webview`

Cause: `--webview` with a binary built without the feature.

Fix: rebuild with the webview feature or use the native renderer.

## directory-not-empty

`Directory is not empty: <dir>`

Cause: the scaffold target contains files.

Fix: choose an empty directory or pass `--force`.

## unknown-element

`tardis-ts: unknown element <name>. Supported: div, section, ...`

Cause: a JSX tag outside the closed set, such as `<article>` or `<pre>`.

Fix: use a supported tag. Use `<section>` or `<div>` for structure.

## unsupported-return

`tardis-ts: component returned an unsupported value (<type>)`

Cause: a component returned a Promise, a DOM node, or another non-scene value.

Fix: return a scene node, an array of nodes, a string, or `null`.

## cannot-mount

`tardis-ts: cannot mount value of type <type>`

Cause: a dynamic region returned an unsupported value.

Fix: return a scene node, array, string, number, bigint, or `null`.

## web-host-no-dom

`tardis-ts: the web host needs a DOM`

Cause: `WebHost` was created in QuickJS or Node.

Fix: use the native host or provide a DOM such as jsdom.

## hydrate-no-dom

`tardis-ts: hydrate needs a DOM; use renderToString on the server`

Cause: `hydrate` ran without `document`.

Fix: call `hydrate` only in the browser. Use `renderToString` on the server.

## hydrate-container

`tardis-ts: hydrate needs an HTMLElement container`

Cause: the container is not an `HTMLElement`.

Fix: pass `document.getElementById("app")` or another element.

## hydration-mismatch

`[tardis] hydration content mismatch; patched server markup`

Cause: server and client text differ.

Fix: make the first client render match the server. Use `onMismatch` to log both strings.

## missing-parent

`tardis web: missing parent <id>`

Cause: a patch references a parent that does not exist.

Fix: report a framework bug with the patch and scene dump.

## invalid-style

`invalid backgroundColor`, `unknown flexDirection`, `unknown justifyContent`, `unknown alignItems`, `unknown alignSelf`, `unknown flexWrap`, `unknown textAlign`, `unknown whiteSpace`, `unknown textOverflow`, `unknown position`

Cause: a style value is outside the accepted set.

Fix: use a value from the style reference. Native rejects the patch if a style value is invalid.

## scene-runtime-missing

`tardis-ts: scene runtime not found.`

Cause: the package is not built and no runtime override is set.

Fix: run `npm run build`, or set `TARDIS_TS_SCENE_ENTRY`.

## web-host-missing

`tardis-ts: web host not found.`

Cause: the web runtime is not built and no override is set.

Fix: run `npm run build`, or set `TARDIS_TS_WEB_ENTRY`.

## native-exit

`native runtime exited with <code>` or native stderr.

Cause: the native screenshot process failed.

Fix: run `tardis-ts build` first. Check the native runtime and the display.

## invalid-flag

`unknown platform`, `unknown styling`, `unknown template`, `unknown package manager`, `--target must be native or web`, `--width must be a positive number`.

Cause: a CLI flag has an invalid value.

Fix: use a value from `tardis-ts <command> --help`.

## devtools-no-dom

`tardis-ts: devtools needs a DOM.`

Cause: devtools ran in QuickJS or Node.

Fix: install devtools only on web.

## install-failed

`tardis-ts: install failed: <message>`

Cause: the package manager install failed.

Fix: run the install yourself and check the registry.

## unsupported-type

`tardis-ts: unsupported JSX element type: <type>`

Cause: the first argument to `jsx` is not a string, component, or `Fragment`.

Fix: use a supported tag or a component.

## invalid-config

`<file>: desktop must be "native" or "webview"`

Cause: `tardis.json` has an invalid desktop host.

Fix: use `"native"` or `"webview"`.

## build-failed

`tardis-ts: build failed.`

Cause: the TSX bundle did not compile.

Fix: fix the first compiler error, then save again.

## patch-listener

`tardis-ts: patch listener failed.`

Cause: a devtools or test listener threw.

Fix: catch errors inside the listener.

## See also

- [Style reference](styles.md)
- [Patch protocol](patch-protocol.md)
- [Limits](../limits.md)
