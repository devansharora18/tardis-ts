import { spawnSync } from 'node:child_process'
import fs from 'node:fs/promises'
import fsSync from 'node:fs'
import path from 'node:path'
import { createPrompter, isInteractive, type Prompter } from '../lib/prompt'

export type Platform = 'native' | 'web' | 'both'
export type Styling = 'default' | 'tailwind'
export type Template = 'counter' | 'form' | 'sheet'
export type PackageManager = 'npm' | 'pnpm' | 'yarn' | 'bun'

export interface ScaffoldOptions {
  name?: string
  platform?: Platform
  styling?: Styling
  template?: Template
  packageManager?: PackageManager
  install?: boolean
  git?: boolean
  force?: boolean
  prompt?: boolean
}

export interface ResolvedScaffold {
  name: string
  platform: Platform
  styling: Styling
  template: Template
  packageManager: PackageManager
  install: boolean
  git: boolean
}

export interface ScaffoldResult {
  dir: string
  options: ResolvedScaffold
  files: string[]
}

const TSCONFIG = `{
  "compilerOptions": {
    "target": "ES2020",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "jsx": "preserve",
    "strict": true,
    "noEmit": true,
    "skipLibCheck": true
  },
  "include": ["**/*.tsx", "**/*.ts"]
}
`

const TAILWIND_CONFIG = `/** @type {import('tailwindcss').Config} */
export default {
  content: ['./app.tsx', './pages/**/*.tsx', './components/**/*.tsx'],
  theme: {
    extend: {
      colors: { canvas: '#0a0a0a', panel: '#111111', line: '#222222' },
    },
  },
  plugins: [],
}
`

const POSTCSS_CONFIG = `export default {
  plugins: { tailwindcss: {}, autoprefixer: {} },
}
`

const TAILWIND_CSS = `@tailwind base;
@tailwind components;
@tailwind utilities;

html, body, #app { height: 100%; margin: 0; }
#app > [data-tardis-ts="0"] {
  align-items: center;
  justify-content: center;
}
body {
  background: #0a0a0a;
  color: #ededed;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
}
`

function entry(component: string, from: string): string {
  return `import '@devansharora18/tardis-ts/web'
import { render } from '@devansharora18/tardis-ts/scene'
import { ${component} } from '${from}'

render(<${component} />)
`
}

function counterPage(tailwind: boolean): string {
  const className = tailwind ? ' className="min-h-screen p-8 text-white"' : ''
  return `import { Counter } from '../../components/Counter'

// The page composes components and holds layout, not state.
export function HomePage() {
  return (
    <main${className} style={{ padding: 32, gap: 12 }}>
      <h1>Hello, Tardis</h1>
      <Counter />
    </main>
  )
}
`
}

function counterComponent(): string {
  return `import { useState } from '@devansharora18/tardis-ts/scene'

// One component per file, named after the component.
export function Counter() {
  const [count, setCount] = useState(0)

  return (
    <div style={{ gap: 12 }}>
      <p>Count: {count}</p>
      <button style={{ width: 180 }} onClick={() => setCount(count + 1)}>
        Increment
      </button>
    </div>
  )
}
`
}

function formPage(tailwind: boolean): string {
  const className = tailwind ? ' className="min-h-screen p-8 text-white"' : ''
  return `import { SignupForm } from '../../components/SignupForm'

export function SignupPage() {
  return (
    <main${className} style={{ padding: 32 }}>
      <SignupForm />
    </main>
  )
}
`
}

function formComponent(): string {
  return `import {
  Checkbox,
  createForm,
  FormField,
  TextField,
  useState,
} from '@devansharora18/tardis-ts/scene'
import { validateSignup, type SignupValues } from '../lib/validation'

export function SignupForm() {
  const [subscribed, setSubscribed] = useState(false)
  const form = createForm<SignupValues>({
    initial: { name: '', email: '' },
    validate: validateSignup,
    onSubmit: async (values) => {
      await new Promise((resolve) => setTimeout(resolve, 300))
      console.log('submitted', values, { subscribed: subscribed() })
    },
  })
  const name = form.field('name')
  const email = form.field('email')

  return (
    <div style={{ gap: 16, width: 420 }}>
      <h1>Sign up</h1>
      <FormField label="Name" error={() => name.error()}>
        <TextField
          value={name.value}
          onChange={name.onChange}
          onBlur={name.onBlur}
          placeholder="Ada Lovelace"
        />
      </FormField>
      <FormField label="Email" error={() => email.error()}>
        <TextField
          value={email.value}
          onChange={email.onChange}
          onBlur={email.onBlur}
          placeholder="ada@example.com"
        />
      </FormField>
      <Checkbox
        checked={() => subscribed()}
        onChange={setSubscribed}
        label="Send product updates"
      />
      <button style={{ width: 160 }} onClick={() => void form.submit()}>
        {form.submitting() ? 'Submitting…' : 'Create account'}
      </button>
      {form.submitted() ? <p>Welcome aboard.</p> : null}
      {form.submitError() ? (
        <p style={{ color: '#ff7b72' }}>{form.submitError()?.message}</p>
      ) : null}
    </div>
  )
}
`
}

function validationModule(): string {
  return `export type SignupValues = {
  name: string
  email: string
}

export type SignupErrors = Partial<Record<keyof SignupValues, string>>

export function validateSignup(values: SignupValues): SignupErrors {
  const errors: SignupErrors = {}
  if (!values.name.trim()) errors.name = 'Name is required'
  if (!values.email.includes('@')) errors.email = 'Enter a valid email'
  return errors
}
`
}

function sheetPage(tailwind: boolean): string {
  const className = tailwind ? ' className="min-h-screen p-6 text-white"' : ''
  return `import { VirtualList } from '@devansharora18/tardis-ts/scene'
import { COLUMNS, ROWS, ROW_HEIGHT } from '../../lib/sheet'

export function SheetPage() {
  return (
    <main${className} style={{ padding: 24, gap: 12 }}>
      <h1>100,000 rows</h1>
      <div style={{ flexDirection: 'row', gap: 1 }}>
        <span style={{ width: 56, color: '#8b949e' }}>#</span>
        {COLUMNS.map((column) => (
          <span key={column} style={{ width: 110, color: '#8b949e' }}>
            {column}
          </span>
        ))}
      </div>
      <VirtualList
        items={ROWS}
        rowHeight={ROW_HEIGHT}
        height={620}
        overscan={8}
        renderRow={(row) => (
          <div
            style={{
              height: ROW_HEIGHT,
              flexDirection: 'row',
              gap: 1,
              backgroundColor: row % 2 === 0 ? '#111111' : '#0e0e0e',
            }}
          >
            <span style={{ width: 56, color: '#666666' }}>{row}</span>
            {COLUMNS.map((column) => (
              <span key={column} style={{ width: 110, color: '#ededed' }}>
                {column + row}
              </span>
            ))}
          </div>
        )}
      />
      <p style={{ color: '#666666' }}>
        Wheel to scroll. Virtualized: only visible rows mount.
      </p>
    </main>
  )
}
`
}

function sheetModule(): string {
  return `export const ROW_HEIGHT = 32
export const COLUMNS = ['A', 'B', 'C', 'D', 'E', 'F']
export const ROWS = Array.from({ length: 100_000 }, (_, index) => index + 1)
`
}

function templateFiles(template: Template, tailwind: boolean): Array<[string, string]> {
  if (template === 'form') {
    return [
      ['app.tsx', entry('SignupPage', './pages/signup/main')],
      ['pages/signup/main.tsx', formPage(tailwind)],
      ['components/SignupForm.tsx', formComponent()],
      ['lib/validation.ts', validationModule()],
    ]
  }
  if (template === 'sheet') {
    return [
      ['app.tsx', entry('SheetPage', './pages/sheet/main')],
      ['pages/sheet/main.tsx', sheetPage(tailwind)],
      ['lib/sheet.ts', sheetModule()],
    ]
  }
  return [
    ['app.tsx', entry('HomePage', './pages/home/main')],
    ['pages/home/main.tsx', counterPage(tailwind)],
    ['components/Counter.tsx', counterComponent()],
  ]
}

function readme(name: string, options: ResolvedScaffold): string {
  const web = options.platform === 'web' || options.platform === 'both'
  const native = options.platform === 'native' || options.platform === 'both'
  const sections: string[] = [
    `# ${name}`,
    '',
    'Generated by `tardis-ts create`.',
    '',
    `- Platforms: **${options.platform}**`,
    `- Styling: **${options.styling}**`,
    `- Template: **${options.template}**`,
    '',
    '## Structure',
    '',
    '`app.tsx` is the entry. Pages live in `pages/<name>/main.tsx`, components in',
    '`components/`, and pure logic in `lib/`.',
    '',
  ]
  if (web) {
    sections.push(
      '## Web',
      '',
      '```sh',
      'npm run dev:web',
      '```',
      '',
      'Build: `npm run build:web`. Preview: `npm run preview`.',
      ''
    )
  }
  if (native) {
    sections.push(
      '## Native',
      '',
      '```sh',
      'npm run dev',
      '```',
      '',
      'If no platform package is installed, build the runtime once:',
      '',
      '```sh',
      'cargo build --release --manifest-path node_modules/@devansharora18/tardis-ts/native/Cargo.toml',
      '```',
      '',
      'Screenshot: `npm run screenshot`.',
      ''
    )
  }
  if (options.styling === 'tailwind') {
    sections.push(
      '## Tailwind',
      '',
      'Tailwind classes apply on the **web** target. Native uses the inline style',
      'objects, so keep those as the cross-platform baseline. Build scripts write',
      '`dist/web/app.css` and link it from the generated shell. If you add classes',
      'while the dev server is running, re-run `npm run css`.',
      ''
    )
  }
  return sections.join('\n')
}

function detectPackageManager(cwd: string): PackageManager {
  const checks: Array<[string, PackageManager]> = [
    ['bun.lockb', 'bun'],
    ['pnpm-lock.yaml', 'pnpm'],
    ['yarn.lock', 'yarn'],
    ['package-lock.json', 'npm'],
  ]
  for (const [file, manager] of checks) {
    if (fsSync.existsSync(path.join(cwd, file))) return manager
  }
  return 'npm'
}

async function askOptions(
  cwd: string,
  options: ScaffoldOptions,
  prompter: Prompter
): Promise<ResolvedScaffold> {
  const platform =
    options.platform ??
    (await prompter.select<Platform>(
      'Which platforms?',
      [
        { label: 'Native + Web', value: 'both', hint: '(one TSX app)' },
        { label: 'Web only', value: 'web' },
        { label: 'Native only', value: 'native' },
      ],
      'both'
    ))

  let styling =
    options.styling ??
    (await prompter.select<Styling>(
      'Styling',
      [
        { label: 'Tardis style objects', value: 'default' },
        {
          label: 'Tailwind CSS',
          value: 'tailwind',
          hint: platform === 'native' ? '(web only)' : '(web target)',
        },
      ],
      'default'
    ))
  if (styling === 'tailwind' && platform === 'native') {
    console.log('  Tailwind needs the web target; using Tardis styles.')
    styling = 'default'
  }

  const template =
    options.template ??
    (await prompter.select<Template>(
      'Template',
      [
        { label: 'Counter', value: 'counter' },
        { label: 'Form + validation', value: 'form' },
        { label: '100k-row sheet', value: 'sheet' },
      ],
      'counter'
    ))

  const detected = detectPackageManager(cwd)
  const packageManager =
    options.packageManager ??
    (await prompter.select<PackageManager>(
      'Package manager',
      [
        { label: 'npm', value: 'npm' },
        { label: 'pnpm', value: 'pnpm' },
        { label: 'yarn', value: 'yarn' },
        { label: 'bun', value: 'bun' },
      ],
      detected
    ))

  const install =
    options.install ?? (await prompter.confirm('Install dependencies?', true))
  const git =
    options.git ?? (await prompter.confirm('Initialize a git repository?', true))

  return {
    name: options.name ?? 'tardis-app',
    platform,
    styling,
    template,
    packageManager,
    install,
    git,
  }
}

function packageJson(name: string, options: ResolvedScaffold): string {
  const web = options.platform === 'web' || options.platform === 'both'
  const native = options.platform === 'native' || options.platform === 'both'
  const scripts: Record<string, string> = {}
  if (native) {
    scripts['dev'] = 'tardis-ts dev'
    scripts['build'] = 'tardis-ts build'
    scripts['screenshot'] = 'tardis-ts screenshot'
  }
  if (web) {
    const css = options.styling === 'tailwind'
    scripts['dev:web'] = css
      ? 'npm run css && tardis-ts dev --target web --css dist/web/app.css'
      : 'tardis-ts dev --target web'
    scripts['build:web'] = css
      ? 'npm run css && tardis-ts build --target web --css dist/web/app.css'
      : 'tardis-ts build --target web'
    scripts['preview'] = 'tardis-ts preview'
    if (css) {
      scripts['css'] =
        'tailwindcss -i ./src/styles.css -o ./dist/web/app.css --minify'
    }
  }
  if (!native && web) {
    scripts['dev'] = scripts['dev:web']!
    scripts['build'] = scripts['build:web']!
  }

  const devDependencies: Record<string, string> = {}
  if (options.styling === 'tailwind') {
    devDependencies['tailwindcss'] = '^3.4.0'
    devDependencies['postcss'] = '^8.4.0'
    devDependencies['autoprefixer'] = '^10.4.0'
  }

  return `${JSON.stringify(
    {
      name,
      version: '0.1.0',
      private: true,
      type: 'module',
      scripts,
      dependencies: {
        '@devansharora18/tardis-ts': '^2.0.0-alpha.0',
      },
      ...(Object.keys(devDependencies).length > 0 ? { devDependencies } : {}),
    },
    null,
    2
  )}\n`
}

function agentsFile(name: string): string {
  return `# AGENTS.md

${name} is a Tardis TS app. Components run once and return a retained scene tree.
Signals update only the nodes that read them and emit a JSON patch.
A Rust renderer draws the scene natively; a DOM host draws it on web.
There is no virtual DOM and no second codebase. Version: 2.0.0-alpha.0.

## Commands

- \`npm run dev\` — native window.
- \`npm run dev:web\` — browser.
- \`npm run build\` / \`npm run build:web\`.
- \`npx @devansharora18/tardis-ts screenshot app.tsx -o shot.png\`.
- Read the full guide: https://unpkg.com/@devansharora18/tardis-ts@alpha/docs/llms-full.txt

## Rules

1. Components run once. Put reactive branches in JSX.
   Wrong: \`if (open()) return <Panel />\`
   Right: \`return <div>{open() ? <Panel /> : <Closed />}</div>\`
2. \`useState\` returns \`[value, set]\`. The value is callable.
   Wrong: \`setCount(count)\`
   Right: \`setCount(count + 1)\`
3. Braced component props compile to getters. Read them lazily.
   Wrong: \`const title = props.title\`
   Right: \`return <h1>{props.title}</h1>\`
4. Hooks share React names, not React semantics. \`deps\` are getters.
   Wrong: \`useEffect(fn, [count()])\`
   Right: \`useEffect(fn, [count])\`
5. \`onClick\` and \`onPress\` are the same.
6. Styles are typed objects and flexbox only. \`className\` is web-only.
   Wrong: \`style={{ display: "grid" }}\`
   Right: \`style={{ flexDirection: "row", gap: 8 }}\`
7. Dynamic arrays rebuild. Do not keep caret, focus, scroll, or local state in rows.
8. \`ScrollView\` needs \`contentHeight\`. \`VirtualList\` needs a fixed \`rowHeight\`.
9. Mixed inline text wraps per span, not as one paragraph.
10. Native has no horizontal scroll, grid, z-index, transforms, shadows, or animations.
11. Patches are atomic. A bad frame keeps the last good tree.
12. \`hydrate\` is a verified remount, not server-node adoption.

## Before you write code

- Read \`docs/llms.txt\` and check the limits page for missing features.
- Use \`TextField\`, \`Checkbox\`, \`Select\`, \`RadioGroup\`, \`VirtualList\`, \`ScrollView\`, \`Dialog\`, \`Router\`, and \`Link\`.
- Wrap state values when a component reads once: \`value={value()}\`, \`checked={on()}\`, \`open={open()}\`.
- Never invent APIs or imports. Check \`site/docs/content/reference/api/\`.
`
}

function claudeFile(): string {
  return 'Read AGENTS.md.\n'
}

async function writeProject(
  dir: string,
  options: ResolvedScaffold,
  force: boolean
): Promise<string[]> {
  const existing = await fs.readdir(dir).catch(() => [] as string[])
  if (existing.length > 0 && !force) {
    throw new Error(
      `Directory is not empty: ${dir}\n` +
        `  Cause: the scaffold target contains files.\n` +
        `  Fix: choose an empty directory or pass --force.\n` +
        `  Docs: ${'https://github.com/devansharora18/tardis-ts/blob/main/site/docs/content/reference/errors.md'}#directory-not-empty`
    )
  }
  await fs.mkdir(dir, { recursive: true })
  const files: string[] = []
  const write = async (relative: string, content: string): Promise<void> => {
    const target = path.join(dir, relative)
    await fs.mkdir(path.dirname(target), { recursive: true })
    await fs.writeFile(target, content, 'utf8')
    files.push(relative)
  }

  const tailwind = options.styling === 'tailwind'
  for (const [relative, content] of templateFiles(options.template, tailwind)) {
    await write(relative, content)
  }
  await write('package.json', packageJson(options.name, options))
  await write('tsconfig.json', TSCONFIG)
  await write('.gitignore', 'node_modules\ndist\n*.png\n')
  await write('README.md', readme(options.name, options))
  await write('AGENTS.md', agentsFile(options.name))
  await write('CLAUDE.md', claudeFile())
  if (tailwind) {
    await write('tailwind.config.js', TAILWIND_CONFIG)
    await write('postcss.config.js', POSTCSS_CONFIG)
    await write('src/styles.css', TAILWIND_CSS)
  }
  return files
}

export async function createProject(
  dir: string,
  options: ScaffoldOptions = {}
): Promise<ScaffoldResult> {
  const target = path.resolve(dir)
  const interactive = options.prompt !== false && isInteractive()
  const inferred =
    path
      .basename(target)
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'tardis-app'
  const name = options.name ?? inferred

  let resolved: ResolvedScaffold
  if (interactive) {
    const prompter = createPrompter()
    try {
      resolved = await askOptions(target, { ...options, name }, prompter)
    } finally {
      prompter.close()
    }
  } else {
    resolved = {
      name,
      platform: options.platform ?? 'both',
      styling: options.styling ?? 'default',
      template: options.template ?? 'counter',
      packageManager: options.packageManager ?? detectPackageManager(target),
      install: options.install ?? false,
      git: options.git ?? false,
    }
    if (resolved.styling === 'tailwind' && resolved.platform === 'native') {
      resolved.styling = 'default'
    }
  }

  const files = await writeProject(target, resolved, options.force ?? false)

  if (resolved.git) {
    spawnSync('git', ['init', '-q'], { cwd: target, stdio: 'ignore' })
  }
  if (resolved.install) {
    const command =
      resolved.packageManager === 'yarn'
        ? ['yarn']
        : resolved.packageManager === 'bun'
          ? ['bun', 'install']
          : [resolved.packageManager, 'install']
    const result = spawnSync(command[0]!, command.slice(1), {
      cwd: target,
      stdio: 'inherit',
    })
    if (result.error) {
      console.warn(
        `tardis-ts: install failed: ${result.error.message}\n` +
          `  Cause: the package manager install failed.\n` +
          `  Fix: run the install yourself and check the registry.\n` +
          `  Docs: https://github.com/devansharora18/tardis-ts/blob/main/site/docs/content/reference/errors.md#install-failed`
      )
    }
  }

  return { dir: target, options: resolved, files }
}

export async function initProject(
  cwd = process.cwd(),
  options: ScaffoldOptions = {}
): Promise<ScaffoldResult> {
  return createProject(cwd, options)
}
