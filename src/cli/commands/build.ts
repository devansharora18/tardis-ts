import fs from 'node:fs'
import path from 'node:path'
import { bundleApp } from '../../compiler/bundle'
import { findEntry } from '../lib/native'

export type BuildTarget = 'native' | 'web'

export interface BuildOptions {
  entry?: string
  /** Directory of `pages/<route>/main.tsx` entries. One shell per route. */
  pages?: string
  title?: string
  out?: string
  minify?: boolean
  target?: BuildTarget
  css?: string
}

export interface BuildResult {
  target: BuildTarget
  entry: string
  outfile: string
  bytes: number
  shell?: string
}

/**
 * Filesystem routing: every `<pages>/<route>/main.tsx` becomes `<out>/<route>/`.
 * The route name is the directory name; `index` maps to `/`.
 */
export async function buildPages(
  cwd = process.cwd(),
  options: BuildOptions = {}
): Promise<BuildResult[]> {
  const pagesRoot = path.resolve(cwd, options.pages ?? 'pages')
  const outRoot = path.resolve(cwd, options.out ?? 'dist/web')
  const names = fs
    .readdirSync(pagesRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort()
  const results: BuildResult[] = []
  for (const name of names) {
    const entry = path.join(pagesRoot, name, 'main.tsx')
    if (!fs.existsSync(entry)) continue
    const route = name === 'index' ? '' : name
    const outfile = path.join(outRoot, route, 'app.js')
    fs.mkdirSync(path.dirname(outfile), { recursive: true })
    const bundle = await bundleApp({
      entry,
      outfile,
      minify: options.minify,
      target: 'web',
      css: options.css,
      title: options.title ? `${options.title} · ${name}` : name,
    })
    results.push({
      target: 'web',
      entry,
      outfile: bundle.outfile,
      bytes: bundle.bytes,
      shell: bundle.shell,
    })
  }
  return results
}

export async function buildApp(
  cwd = process.cwd(),
  options: BuildOptions = {}
): Promise<BuildResult> {
  const target = options.target ?? 'native'
  const entry = findEntry(cwd, options.entry)
  const defaultOut = target === 'web' ? 'dist/web/app.js' : 'dist/app.js'
  const outfile = path.resolve(cwd, options.out ?? defaultOut)
  const bundle = await bundleApp({
    entry,
    outfile,
    minify: options.minify,
    target,
    css: options.css,
    title: options.title,
  })
  return {
    target,
    entry,
    outfile: bundle.outfile,
    bytes: bundle.bytes,
    shell: bundle.shell,
  }
}
