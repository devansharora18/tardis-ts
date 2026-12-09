#!/usr/bin/env node
// Build the landing page and docs site into site/dist.
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'

const root = path.resolve('.')
const dist = path.join(root, 'site/dist')
fs.rmSync(dist, { recursive: true, force: true })
fs.mkdirSync(path.join(dist, 'docs'), { recursive: true })

execFileSync(process.execPath, ['scripts/build-docs-content.mjs'], { stdio: 'inherit' })

fs.copyFileSync(path.join(root, 'site/shared/site.css'), path.join(dist, 'site.css'))
fs.copyFileSync(path.join(root, 'site/landing/landing.css'), path.join(dist, 'landing.css'))
fs.copyFileSync(path.join(root, 'site/docs/site.css'), path.join(dist, 'docs/site.css'))
fs.copyFileSync(path.join(root, 'site/shared/favicon.svg'), path.join(dist, 'favicon.svg'))
fs.cpSync(path.join(root, 'site/landing/assets'), path.join(dist, 'assets'), { recursive: true })

const cli = path.join(root, 'dist/bin/tardis-ts.js')
if (!fs.existsSync(cli)) {
  console.error('build the package first: npm run build')
  process.exit(1)
}

for (const [entry, out, css, title] of [
  ['site/landing/app.tsx', 'site/dist/app.js', 'site/dist/landing.css', 'Tardis TS: one TSX codebase for native and web'],
  ['site/docs/app.tsx', 'site/dist/docs/app.js', 'site/dist/docs/site.css', 'Tardis TS docs'],
]) {
  execFileSync(
    process.execPath,
    [cli, 'build', entry, '--target', 'web', '--out', out, '--css', css, '--title', title],
    { stdio: 'inherit' },
  )
}

// Raw markdown for every docs page.
fs.cpSync(path.join(root, 'site/docs/content'), path.join(dist, 'docs'), {
  recursive: true,
  filter: (source) => !source.split(path.sep).includes('_notes'),
})
execFileSync(process.execPath, ['scripts/docs/build-llms.mjs'], { stdio: 'inherit' })

const recipeShots = path.join(root, 'examples/docs/recipes')
for (const name of fs.readdirSync(recipeShots)) {
  const shot = path.join(recipeShots, name, 'screenshot.png')
  if (fs.existsSync(shot)) {
    fs.mkdirSync(path.join(dist, 'docs/recipes'), { recursive: true })
    fs.copyFileSync(shot, path.join(dist, 'docs/recipes', `${name}.png`))
  }
}

// Supporting pages get the shared site stylesheet.
execFileSync(
  process.execPath,
  [cli, 'build', '--pages', 'site/support-pages', '--out', 'site/dist', '--css', 'site/dist/site.css', '--title', 'Tardis TS'],
  { stdio: 'inherit' },
)

// Every app page under site/pages/<route>/main.tsx becomes /<route>/.
execFileSync(
  process.execPath,
  [cli, 'build', '--pages', 'site/pages', '--out', 'site/dist', '--title', 'Tardis TS'],
  { stdio: 'inherit' },
)

// Give every generated shell the site favicon and an explicit light/dark scheme.
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      walk(file)
      continue
    }
    if (entry.name !== 'index.html') continue
    const depth = path.relative(dist, dir).split(path.sep).filter(Boolean).length
    const favicon = `${'../'.repeat(depth)}favicon.svg`
    const html = fs
      .readFileSync(file, 'utf8')
      .replace(/<meta name="color-scheme" content="dark" \/>/, '<meta name="color-scheme" content="dark light" />')
      .replace(/<link rel="icon" href="[^"]*" \/>/, `<link rel="icon" href="${favicon}" />`)
    fs.writeFileSync(file, html)
  }
}
walk(dist)

const home = path.join(dist, 'index.html')
const meta = `
<meta name="description" content="Tardis TS turns TSX into a retained scene tree. Signals patch only what changed. A Rust renderer draws it natively; a DOM host draws it on web." />
<meta name="theme-color" content="#0E0F12" />
<meta property="og:title" content="Tardis TS: one TSX codebase for native and web" />
<meta property="og:description" content="Tardis TS turns TSX into a retained scene tree. Signals patch only what changed. A Rust renderer draws it natively; a DOM host draws it on web." />
<meta property="og:type" content="website" />
<meta property="og:image" content="./assets/og.png" />
<meta name="twitter:card" content="summary_large_image" />
`
fs.writeFileSync(home, fs.readFileSync(home, 'utf8').replace('</head>', `${meta}</head>`))
console.log('site: site/dist')
