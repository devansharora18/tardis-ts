import fs from 'node:fs'
import path from 'node:path'

const root = path.resolve('.')
const examples = path.join(root, 'examples/docs/recipes')
const content = path.join(root, 'site/docs/content/recipes')

const recipes = [
  ['counter', 'Counter', 'Build the smallest stateful app.', 'Run the app. Click Increment. The count text changes, and the component does not re-run.', 'Swap `useState` for `createSignal` to move state outside the component.', 'The value is callable. Use `{count}` in JSX and `count + 1` in handlers.'],
  ['todo', 'Todo with persistence', 'Store a todo list in localStorage.', '`load()` reads saved JSON. `useEffect` writes on every list change. Add and toggle update the list.', 'Add filters or a delete button.', 'Dynamic arrays rebuild. Keep editable state outside the list rows.'],
  ['form-async', 'Form with async validation', 'Validate a form locally and asynchronously.', '`createForm` runs sync validation on every edit. `validateAsync` runs before submit. Errors render in `FormField`.', 'Replace the blocked-domain rule with a server check.', 'Flat fields only. No nested arrays or file inputs.'],
  ['login-guard', 'Login flow with router guard', 'Protect a route with a guard.', 'The `/admin` guard returns `/login` when signed out. Signing in navigates to `/admin`.', 'Persist the signed-in flag and add a real login form.', 'Route guards run during render. Keep the auth signal module-level.'],
  ['master-detail', 'Master-detail routes', 'Show a list and a `:param` detail route.', 'The list links to `/people/1`. The route renderer receives `{ id }` and looks up the person.', 'Add edit routes or a back button.', 'Routes match in insertion order. No nested layouts.'],
  ['virtual-table', '100k-row virtual table', 'Render 100k rows without mounting them all.', '`VirtualList` mounts the visible rows plus overscan. `rowHeight` is fixed.', 'Add a filter with `TextField` and pass a filtered array getter.', 'Variable row heights are not measured.'],
  ['searchable-list', 'Searchable list', 'Filter 200 names with a controlled field.', '`useMemo` filters when the query changes. `ScrollView` needs an explicit content height.', 'Use `VirtualList` when the list grows large.', 'Do not put the field inside a rebuilding list.'],
  ['dialog', 'Dialog with focus trap', 'Open a modal and keep focus inside it.', '`Dialog` traps Tab, closes on Escape, and restores focus.', 'Add a form inside the dialog and submit on Enter.', 'Overlays are clipped by ancestors with `overflow: hidden`.'],
  ['tabs', 'Tabs', 'Switch panels with local state.', 'The active tab is a string signal. Each button sets it. The panel reads it.', 'Add keyboard arrow navigation.', 'No built-in tab component. Use roles and focus states.'],
  ['settings', 'Settings page', 'Combine checkbox, select, and radio controls.', 'Each control reads a signal value and writes it back. The summary reads all three.', 'Persist settings in localStorage.', 'Checkbox, Select, and RadioGroup read a getter once. Call the value in the prop.'],
  ['data-fetch', 'Data fetching', 'Load data with `createResource`, refetch, and abort.', 'The fetcher receives an `AbortSignal`. `refetch` aborts the previous request. Last request wins.', 'Replace the static users with `fetch`.', 'No Suspense or shared cache.'],
  ['optimistic', 'Optimistic mutation', 'Show a pending item before the mutation resolves.', 'The list gets a `Saving...` row immediately. `onSuccess` replaces it with the result.', 'Add error rollback in `onError`.', 'Dynamic arrays rebuild. Keys do not preserve row state.'],
  ['rich-note', 'Rich text note', 'Edit styled runs with a toolbar.', '`applyMark` adds bold or italic to the selection. `onChange` stores runs, caret, and anchor.', 'Add color and font-size controls.', 'Native rich text has no cross-block selection, links, tables, or IME preedit.'],
  ['ssr', 'SSR page with hydrate', 'Render HTML on the server and remount on the client.', '`renderToString` serializes the scene. `hydrate` compares text and remounts the live tree.', 'Add a small server with Node and serve `/app.js`.', 'Hydration is a verified remount, not node adoption.'],
  ['native', 'Native app with screenshot test', 'Build one app for native and capture a PNG.', 'Build the native bundle and run `tardis-ts screenshot`. The PNG is the source of truth for the native view.', 'Add `--dump scene.json` and assert on text.', 'macOS and Windows GUI smoke are host checks.'],
]

const check = process.argv.includes('--check')
const stale = []
fs.mkdirSync(content, { recursive: true })
for (const [index, [slug, title, goal, walkthrough, variations, limits]] of recipes.entries()) {
  const dir = path.join(examples, slug)
  const files = fs
    .readdirSync(dir)
    .filter((file) => file.endsWith('.tsx') || file.endsWith('.ts'))
    .sort((a, b) => (a === 'app.tsx' ? -1 : b === 'app.tsx' ? 1 : a.localeCompare(b)))
  const code = files
    .map((file) => {
      const source = fs.readFileSync(path.join(dir, file), 'utf8').trim()
      return `\`${file}\`:\n\n\`\`\`${file.endsWith('.tsx') ? 'tsx' : 'ts'}\n${source}\n\`\`\``
    })
    .join('\n\n')
  const lines = [
    '---',
    `title: ${title}`,
    `description: ${goal}`,
    'group: Recipes',
    `order: ${index + 1}`,
    '---',
    '',
    `# ${title}`,
    '',
    goal,
    '',
    '## Goal',
    '',
    goal,
    '',
    '## Final code',
    '',
    'Complete files from `examples/docs/recipes/' + slug + '/`.',
    '',
    code,
    '',
    `[Native screenshot](./${slug}.png)`,
    '',
    '## Walkthrough',
    '',
    walkthrough,
    '',
    '## Variations',
    '',
    variations,
    '',
    '## Limits',
    '',
    limits,
    '',
    '## See also',
    '',
    '- [Examples catalog](../start/first-app.md)',
    '- [Limits](../limits.md)',
  ]
  const target = path.join(content, `${slug}.md`)
  const next = lines.join('\n') + '\n'
  if (check) {
    if (!fs.existsSync(target) || fs.readFileSync(target, 'utf8') !== next) stale.push(slug)
  } else {
    fs.writeFileSync(target, next)
  }
}
if (check) {
  if (stale.length > 0) {
    console.error(`recipes are stale: ${stale.join(', ')}\nrun: node scripts/docs/build-recipes.mjs`)
    process.exit(1)
  }
  console.log(`docs: ${recipes.length} recipe pages are current`)
} else {
  console.log(`docs: wrote ${recipes.length} recipe pages`)
}
