import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const outdir = path.join(root, 'dist', 'react-paint-reference')

fs.rmSync(outdir, { recursive: true, force: true })
fs.mkdirSync(outdir, { recursive: true })

await build({
  entryPoints: [path.join(root, 'examples-extra/react-paint-reference/app.tsx')],
  outfile: path.join(outdir, 'app.js'),
  bundle: true,
  platform: 'browser',
  format: 'iife',
  target: 'chrome120',
  jsx: 'automatic',
  define: { 'process.env.NODE_ENV': '"production"' },
  logLevel: 'warning',
})

fs.copyFileSync(
  path.join(root, 'examples-extra/react-paint-reference/index.html'),
  path.join(outdir, 'index.html')
)

console.log(`wrote ${path.relative(root, outdir)}`)
