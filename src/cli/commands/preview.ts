import fs from 'node:fs/promises'
import path from 'node:path'
import { serveDirectory, type RunningServer } from '../lib/server'

export interface PreviewOptions {
  dir?: string
  port?: number
}

export async function previewProject(
  cwd = process.cwd(),
  options: PreviewOptions = {}
): Promise<RunningServer> {
  const dir = path.resolve(cwd, options.dir ?? 'dist/web')
  try {
    await fs.access(path.join(dir, 'index.html'))
  } catch {
    throw new Error(
      `No web build at ${dir}.\n` +
        `  Cause: preview ran before a web build.\n` +
        `  Fix: run tardis-ts build --target web, then tardis-ts preview.\n` +
        `  Docs: ${'https://github.com/devansharora18/tardis-ts/blob/main/site/docs/content/reference/errors.md'}#no-web-build`
    )
  }
  const server = await serveDirectory({ dir, port: options.port ?? 4173 })
  console.log(
    `tardis-ts: serving ${path.relative(cwd, dir) || dir} at ${server.url}`
  )
  return server
}
