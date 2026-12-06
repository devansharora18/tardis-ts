import { afterAll, describe, expect, it } from 'vitest'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { serveDirectory } from '../../src/cli/lib/server'

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tardis-serve-'))
fs.mkdirSync(path.join(dir, 'docs'))
fs.writeFileSync(path.join(dir, 'index.html'), '<html><title>home</title></html>')
fs.writeFileSync(path.join(dir, 'docs/index.html'), '<html><title>docs</title></html>')
fs.writeFileSync(path.join(dir, 'site.css'), 'body{}')

afterAll(() => {
  fs.rmSync(dir, { recursive: true, force: true })
})

describe('preview server', () => {
  it('serves a directory url from its index.html', async () => {
    const server = await serveDirectory({ dir, port: 0 })
    try {
      for (const url of ['/', '/docs', '/docs/']) {
        const response = await fetch(`http://127.0.0.1:${server.port}${url}`)
        expect(response.status).toBe(200)
        expect(await response.text()).toContain('<title>')
      }
      const docs = await fetch(`http://127.0.0.1:${server.port}/docs/`)
      expect(await docs.text()).toContain('docs')

      const css = await fetch(`http://127.0.0.1:${server.port}/site.css`)
      expect(css.headers.get('content-type')).toContain('text/css')

      const missing = await fetch(`http://127.0.0.1:${server.port}/nope`)
      expect(missing.status).toBe(404)
    } finally {
      await server.close()
    }
  })
})
