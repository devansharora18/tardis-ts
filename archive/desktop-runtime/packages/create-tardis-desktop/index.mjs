#!/usr/bin/env node
// Scaffold a minimal Tardis app. The generated project depends on the runtime by
// local path until the runtime is published to npm.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const args = process.argv.slice(2)
const valueFlags = new Set(['--runtime'])
const targetArg = args.find(
  (arg, index) => !arg.startsWith('--') && !valueFlags.has(args[index - 1]),
)
const value = (flag) => {
  const index = args.indexOf(flag)
  return index >= 0 && args[index + 1] ? args[index + 1] : undefined
}
const force = args.includes('--force')
const defaultRuntime = path.resolve(fileURLToPath(new URL('../..', import.meta.url)))
const runtimeRoot = path.resolve(value('--runtime') ?? defaultRuntime)
const target = path.resolve(targetArg ?? 'tardis-app')

if (!fs.existsSync(path.join(runtimeRoot, 'packages/react/index.mjs'))) {
  console.error(`not a Tardis runtime: ${runtimeRoot}`)
  process.exit(1)
}
if (fs.existsSync(target) && fs.readdirSync(target).length > 0 && !force) {
  console.error(`${target} is not empty (use --force to overwrite known files)`)
  process.exit(1)
}

const runtimePackage = JSON.parse(fs.readFileSync(path.join(runtimeRoot, 'package.json'), 'utf8'))
const name = path.basename(target).toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '') || 'tardis-app'
const reactVersion = runtimePackage.dependencies?.react ?? '^19.3.1'

fs.mkdirSync(target, { recursive: true })

const write = (file, contents) => {
  const full = path.join(target, file)
  fs.mkdirSync(path.dirname(full), { recursive: true })
  fs.writeFileSync(full, contents)
}

write(
  'package.json',
  `${JSON.stringify(
    {
      name,
      version: '0.0.0',
      private: true,
      type: 'module',
      scripts: {
        dev: 'tardis app.tsx --dev',
        start: 'tardis app.tsx --dev',
        build: 'tardis-pack app.tsx --out dist',
        preview: './dist/tardis',
        appimage: 'tardis-pack app.tsx --out dist --appimage',
        rpm: 'tardis-pack app.tsx --out dist --rpm',
        screenshot: 'tardis app.tsx --dev --screenshot screenshot.png --frames 5',
      },
      dependencies: {
        react: reactVersion,
        'tardis-desktop': `file:${runtimeRoot}`,
      },
    },
    null,
    2,
  )}\n`,
)

write('.npmrc', 'install-links=true\n')
write(
  '.gitignore',
  `node_modules/
dist/
dist.tar.gz
screenshot.png
`,
)
write(
  'tsconfig.json',
  `${JSON.stringify(
    {
      compilerOptions: {
        target: 'ES2022',
        module: 'ESNext',
        moduleResolution: 'Bundler',
        jsx: 'react-jsx',
        strict: true,
        skipLibCheck: true,
        noEmit: true,
      },
      include: ['app.tsx'],
    },
    null,
    2,
  )}\n`,
)
write(
  'app.tsx',
  `import { useState } from 'react'

export default function App() {
  const [count, setCount] = useState(0)
  const [name, setName] = useState('')

  return (
    <main style={{ font: '16px/1.5 sans-serif', padding: 32, color: '#1a1a19', background: '#fff', minHeight: 800 }}>
      <h1 style={{ margin: '0 0 16px', fontSize: 30 }}>Hello from Tardis</h1>
      <p style={{ margin: '0 0 16px', color: '#555' }}>
        A React app in a native window. No webview, no Chromium.
      </p>
      <button onClick={() => setCount((value) => value + 1)} style={{ font: 'inherit', padding: '8px 14px' }}>
        count {count}
      </button>
      <input
        value={name}
        onChange={(event) => setName(event.target.value)}
        placeholder="type here"
        style={{ font: 'inherit', padding: '8px 10px', marginLeft: 12, width: 220 }}
      />
    </main>
  )
}
`,
)
write(
  'README.md',
  `# ${name}

A Tardis desktop app. Linux only for now.

\`\`\`sh
npm install
npm run dev        # TSX through Vite, re-renders on change
npm run screenshot # write screenshot.png without leaving a window open
npm run build      # dist/ + dist.tar.gz (requires Node 20+ at runtime)
npm run preview    # run the packaged app from dist/
npm run appimage   # dist.AppImage (needs appimagetool on PATH, Node 20+ and FUSE)
npm run rpm        # RPM in the project root (needs rpmbuild, Node 20+)
\`\`\`

The generated project points at the local Tardis runtime with a \`file:\`
dependency. Replace it with the published package when one exists.
`,
)

console.log(`created ${target}`)
console.log('  npm install')
console.log('  npm run dev')
