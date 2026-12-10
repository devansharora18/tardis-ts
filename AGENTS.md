# AGENTS.md

## Tardis TS

Tardis TS is a TSX-native UI framework. Components build a retained scene tree once.
Signals update only the nodes that read them and emit a JSON patch.
A Rust renderer draws the scene natively; a DOM host draws it on web; a StringHost renders HTML.
There is no virtual DOM. Components do not re-run. The current version is 2.0.0-alpha.0.
Read `docs/llms.txt` before writing code. Check `site/docs/content/limits.md` for missing features.

## Commands

```sh
npm install
npm run build                 # library and CLI
npm test                      # 262 tests
npm run typecheck
npm run typecheck:apps
npm run docs:check            # API coverage, snippets, links, prose, CLI, recipes, site
npm run site                  # build and serve the site at :4173
npm run pack:check            # pack, install, typecheck, build web
node dist/bin/tardis-ts.js build app.tsx --target web
node dist/bin/tardis-ts.js run app.tsx
node dist/bin/tardis-ts.js screenshot app.tsx -o shot.png
```

## The 12 rules

1. Components run once. Put reactive branches in JSX.
   Wrong: `if (open()) return <Panel />`
   Right: `return <div>{open() ? <Panel /> : <Closed />}</div>`
2. `useState` returns `[value, set]`. The value is callable.
   Wrong: `setCount(count)`
   Right: `setCount(count + 1)`
3. Braced component props compile to getters. Read them lazily.
   Wrong: `const title = props.title`
   Right: `return <h1>{props.title}</h1>`
4. Hooks share React names, not React semantics. `deps` are getters, not a re-render list.
   Wrong: `useEffect(fn, [count()])`
   Right: `useEffect(fn, [count])`
5. `onClick` and `onPress` are the same.
6. Styles are typed objects and flexbox only. `className` is web-only.
   Wrong: `style={{ display: "grid" }}`
   Right: `style={{ flexDirection: "row", gap: 8 }}`
7. Dynamic arrays rebuild their children. No keyed reconciliation.
   Wrong: keep caret state inside a row
   Right: lift it into a signal outside the list
8. `ScrollView` needs `contentHeight`. `VirtualList` needs a fixed `rowHeight`.
9. Mixed inline text wraps per span, not as one paragraph.
10. Native has no horizontal scroll, grid, z-index, transforms, animations, or hover styles.
11. Patches are atomic. A bad frame keeps the last good tree.
12. `hydrate` is a verified remount, not server-node adoption.

## Before you write code

- Read `docs/llms.txt`, then the relevant page under `site/docs/content/`.
- Check `site/docs/content/limits.md` before using a layout, input, or platform feature.
- Run the smallest example first. Use the recipes under `examples/docs/recipes/`.
- Prefer `useState` for component state and `createSignal` for module state.
- Use `TextField`, `Checkbox`, `Select`, `RadioGroup`, `VirtualList`, `ScrollView`, `Dialog`, `Router`, and `Link` instead of hand-building controls.
- Wrap state values when a component reads a getter once: `value={value()}`, `checked={on()}`, `open={open()}`.
- Use `read` when a component receives a value that may be a getter.

## Never

- Invent APIs or imports. Every public export is in `site/docs/content/reference/api/`.
- Use React, ReactDOM, or a CSS file on native.
- Use an `if` branch for reactive UI.
- Rely on keys to preserve focus, caret, scroll, or local state.
- Use `document` or `window` in code that must run natively.
- Claim a feature works when `limits.md` says it is missing.

## Where things live

- `src/compiler/` — TSX transformer and esbuild bundler.
- `src/scene/` — signals, scene tree, hooks, components, router, forms.
- `src/web/` — DOM host.
- `src/ssr/` — StringHost, document shell, hydration.
- `src/cli/` — create, build, run, dev, screenshot, preview.
- `native/crates/core/` — taffy, cosmic-text, tiny-skia, patch decode.
- `native/crates/js/` — QuickJS host.
- `native/crates/cli/` — native window and headless renderer.
- `examples/` — Word, Sheet, Paint, Todo.
- `examples/docs/recipes/` — 15 complete apps.
- `site/docs/content/` — this documentation set.
- `site/landing/` — the landing page.

## Process

- Default to **agile**: short iterate-and-adjust loops, for ~90% of work (85% is also fine — err toward this whenever requirements might shift).
- Use **waterfall** (requirements → design → implementation → test → review, in order, no skipping ahead) only for the ~10–15% of work that is well-defined upfront and benefits from locking scope before touching code — e.g. schema/migration changes, public API contracts, security-sensitive flows. State explicitly when switching modes and why.
- **No big-bang changes.** Every task is broken into the smallest reasonable steps (roughly 5–10% of the total work per step).
- After finishing one step, **stop**. Summarize what changed, then ask for approval before starting the next step. Do not chain multiple steps into one response.
- Treat each step like a single commit: one logical change, one clear message, easy to review or revert on its own. Suggested format:
  ```
  step 3/12: add auth middleware
  - validates JWT on protected routes
  - returns 401 on missing/expired token
  ```
- If a step turns out to be bigger than expected, split it further and say so instead of pushing through.
- **`/snap` is one-shot and non-sticky:** it applies only when the current message literally starts with `/snap` and expires immediately after that task. The next prompt reverts to this incremental process unless it also starts with `/snap`.

## Code

- Write the least code needed to solve the problem. No speculative abstractions, no unused config, no "just in case" flexibility.
- Comment only where the *why* isn't obvious from the code itself. No comments that restate what the line already says.
- No filler, no boilerplate scaffolding "for completeness," no AI-generated-feeling padding (no restating the obvious, no over-explaining, no unnecessary try/catch or defensive code for cases that can't happen here).
- Prefer editing existing files/functions over adding new ones unless a new file is genuinely warranted.
- Match the existing style of the codebase (naming, formatting, patterns) rather than introducing a new convention per step.

## Skills

Use this file for workflow/process rules. Use the relevant `.agents/skills/<name>/SKILL.md` for domain-specific technique — check its `description` frontmatter, but as a quick directory:

| Skill | Use when |
|---|---|
| `architecture` | Starting a new project/module, or restructuring — folder structure, layering, file-size discipline. |
| `ui-ux` | Designing or reviewing any UI — visual direction (Vercel-style minimalism), typography, spacing, color tokens, states, accessibility. |
| `frontend` | Writing frontend code — Vite/Next.js, TypeScript, Tailwind, component/state conventions. Implements `ui-ux` decisions. |
| `backend` | Writing server/API/DB code — stack evaluation (don't default to a managed BaaS), Postgres + FastAPI conventions, security. |
| `docs` | User wants documentation — informal (understanding) or formal (backend docs, architecture docs). Write Markdown first. |
| `pdf` | Generating a PDF from scratch in Python. Not for reading/merging PDFs. Formal docs go `docs` → `pdf`, in that order. |
| `snap` | **Only** when the *current* message starts with literal `/snap`. One-shot, non-sticky — never carries to the next prompt. Suspends the incremental workflow for one task only; standards still apply. |

Apply skills together when a task spans domains (e.g. a new feature touches `architecture` + `frontend` + `backend`) rather than picking just one.