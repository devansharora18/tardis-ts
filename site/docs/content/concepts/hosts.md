---
title: Hosts
description: Run one scene tree on native, web, and server hosts.
group: Concepts
order: 6
---

# Hosts

This page explains how the native, web, and server hosts consume the same patch stream.

## Point

The runtime emits JSON patches. A host applies them. The runtime does not know what draws the scene.

## Three hosts

| Host | Draws with | Use |
|---|---|---|
| Native | Rust core: taffy, cosmic-text, tiny-skia, a real window | Linux, macOS, Windows |
| Web | DOM host: divs, CSS flex, browser text | Any browser |
| Server | StringHost: HTML with inline styles and ARIA | SSR and hydration |

## Patch stream

A patch contains eight ops: create, destroy, style, text, image, insert, scroll, clip.
Newer builds add a11y, focus, runs, and selection ops.

```json
{"v":0,"frame":1,"ops":[
  {"op":"create","id":1,"kind":"view","parent":0,"index":0},
  {"op":"text","id":2,"value":"Count: 1"}
]}
```

A patch applies whole or not at all. Node ids are never reused.
JS keeps one patch in flight. The host sends a `frame` event when it is ready for the next.

## Native

The Rust core decodes patches, lays out with taffy, shapes text with cosmic-text, and rasterizes with tiny-skia.
QuickJS runs the app bundle. Input arrives as events. In v0 everything runs on the UI thread.

## Web

The DOM host maps views to divs, text to pre-wrap text, and images to img.
Semantic tags stay semantic. Pointer events are delegated from the container.

## Server

`renderToString` installs a StringHost and serializes the scene to HTML.
`hydrate` renders into a staging host, compares text, then moves the live tree in.
This is a verified remount, not node adoption. There is no streaming.

## Rules

- Import `@devansharora18/tardis-ts/web` once in the entry for the web target.
- Do not call DOM APIs in app code that must run natively.
- Test native and web separately. Layout and text differ.
- Treat a bad patch as fatal to that frame, not to the app.

## Common mistakes

Wrong: `document.querySelector` inside a component that also runs natively.

Right: use scene state and events.

Wrong: assume `hydrate` adopts server nodes.

Right: expect a verified remount.

## See also

- [Patch protocol](../reference/patch-protocol.md)
- [SSR and hydration](../guides/ssr-hydration.md)
- [Native builds](../guides/native-builds.md)
