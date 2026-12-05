# Routing

Two layers, and they are deliberately separate.

## 1. Filesystem routes (build time)

```
pages/
  index/main.tsx      ->  /
  code/main.tsx       ->  /code/
  sheet/main.tsx      ->  /sheet/
```

```sh
tardis-ts build --pages pages --out dist/web --title "My app"
```

Every `<pages>/<route>/main.tsx` is bundled on its own and written to
`<out>/<route>/`, `index` mapping to the root. Each page gets the normal web
shell, so it is a real URL that can be bookmarked, crawled and served by any
static host. The route name is the directory name; there is no config file.

The site uses this directly: `site/pages/<route>/main.tsx` (sixteen tiny files,
one per example) builds `/code`, `/paint`, `/sheet`, … and the landing links to
them.

Not yet implemented at this layer: dynamic segments (`pages/[slug]/main.tsx`),
nested layouts per directory, and per-route metadata.

## 2. The in-app router (run time)

`src/scene/router.ts` is the next-style router for a single app. It is a path
signal plus a route table; browser history is an adapter, native uses an
in-memory stack.

```ts
const router = createRouter({
  routes: {
    '/': () => jsx(Home, {}),
    '/users/:id': ({ id }) => jsx(User, { id }),
    '/files/*': () => jsx(Files, {}),
  },
})

router.path()          // current path, reactive
router.navigate('/users/42')
router.back(); router.forward()
```

- `:param` captures one segment, `*` is a terminal catch-all.
- Guards return `false` to block a navigation or a path string to redirect.
- `scrollRestoration` keeps a scroll offset per path in browsers.

Because the path is a signal, a view is just `dynamic(() => router.render())`.

## What is missing

Client-side transitions across the filesystem routes are not wired: each route
is its own document, so a link is a full load. The pieces for soft navigation
already exist (`navigate()`, path signal, history adapter) — what is missing is
an anchor interceptor that routes same-origin clicks through the in-app router
and a client manifest of the bundled pages.
