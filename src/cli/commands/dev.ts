import { spawn, type ChildProcess } from 'node:child_process'
import path from 'node:path'
import chokidar from 'chokidar'
import { buildApp, type BuildOptions } from './build'
import { webviewRunArgs } from './run'
import { readAppConfig } from '../lib/config'
import { findEntry, findNativeBinary, nativeFeatures } from '../lib/native'
import { serveDirectory } from '../lib/server'

export interface DevOptions extends BuildOptions {
  width?: number
  height?: number
  port?: number
  /** Force the desktop webview or the native renderer; `undefined` follows tardis.json. */
  webview?: boolean
}

export async function devApp(
  cwd = process.cwd(),
  options: DevOptions = {}
): Promise<void> {
  const entry = findEntry(cwd, options.entry)
  const config = readAppConfig(entry)
  const webview = options.webview ?? config.desktop === 'webview'
  const width = options.width ?? config.width ?? 800
  const height = options.height ?? config.height ?? 600
  const title = options.title ?? config.title

  if (options.target === 'web') {
    await devWeb(cwd, { ...options, entry })
    return
  }

  if (webview) {
    await devWebview(cwd, { ...options, entry, width, height, title })
    return
  }

  const binary = findNativeBinary(cwd)
  let child: ChildProcess | null = null
  let stopping = false
  let building = false
  let again = false

  const start = async (): Promise<void> => {
    if (building || stopping) {
      again = true
      return
    }
    building = true
    try {
      const built = await buildApp(cwd, { ...options, entry })
      if (stopping) return
      child?.kill('SIGTERM')
      child = spawn(
        binary,
        [
          '--bundle',
          built.outfile,
          '--width',
          String(width),
          '--height',
          String(height),
          ...(title ? ['--title', title] : []),
        ],
        { stdio: 'inherit' }
      )
      child.once('exit', (code) => {
        if (!stopping) {
          console.log(`tardis-ts: app exited (${code ?? 0}); watching for changes`)
        }
      })
      console.log(
        `tardis-ts: built ${path.relative(cwd, built.outfile)} (${built.bytes} bytes)`
      )
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err)
      console.error(
        `tardis-ts: build failed.\n` +
          `  Cause: the TSX bundle did not compile.\n` +
          `  Fix: fix the first compiler error, then save again.\n` +
          `  Docs: https://github.com/devansharora18/tardis-ts/blob/main/site/docs/content/reference/errors.md#build-failed\n` +
          message
      )
    } finally {
      building = false
      if (again && !stopping) {
        again = false
        void start()
      }
    }
  }

  await start()

  const watcher = chokidar.watch(['**/*.tsx', '**/*.ts'], {
    cwd,
    ignoreInitial: true,
    ignored: ['**/node_modules/**', '**/dist/**', '**/native/**'],
  })
  let timer: ReturnType<typeof setTimeout> | null = null
  watcher.on('all', () => {
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => void start(), 120)
  })
  console.log('tardis-ts: watching for changes (ctrl-c to stop)')

  await new Promise<void>((resolve) => {
    const stop = (): void => {
      if (stopping) return
      stopping = true
      if (timer) clearTimeout(timer)
      void watcher.close()
      child?.kill('SIGTERM')
      resolve()
    }
    process.once('SIGINT', stop)
    process.once('SIGTERM', stop)
  })
}

async function devWebview(
  cwd: string,
  options: DevOptions & { entry: string; width: number; height: number }
): Promise<void> {
  const binary = findNativeBinary(cwd)
  if (!nativeFeatures(binary).includes('webview')) {
    throw new Error(
      'This native binary has no webview host.\n' +
        '  Cause: --webview needs a binary built with the webview feature.\n' +
        '  Fix: npm run build:native:webview, or use the native renderer.\n' +
        `  Docs: https://github.com/devansharora18/tardis-ts/blob/main/site/docs/content/reference/errors.md#webview-missing`
    )
  }
  let child: ChildProcess | null = null
  let stopping = false
  let building = false
  let again = false
  const outfile = path.resolve(cwd, 'dist/webview/app.js')

  const build = async (): Promise<void> => {
    if (building || stopping) {
      again = true
      return
    }
    building = true
    try {
      const built = await buildApp(cwd, {
        ...options,
        entry: options.entry,
        target: 'web',
        out: outfile,
      })
      if (stopping) return
      server.bump()
      console.log(
        `tardis-ts: built ${path.relative(cwd, built.outfile)} (${built.bytes} bytes)`
      )
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err)
      console.error(
        `tardis-ts: build failed.\n` +
          `  Cause: the TSX bundle did not compile.\n` +
          `  Fix: fix the first compiler error, then save again.\n` +
          `  Docs: https://github.com/devansharora18/tardis-ts/blob/main/site/docs/content/reference/errors.md#build-failed\n` +
          message
      )
    } finally {
      building = false
      if (again && !stopping) {
        again = false
        void build()
      }
    }
  }

  const first = await buildApp(cwd, {
    ...options,
    entry: options.entry,
    target: 'web',
    out: outfile,
  })
  const server = await serveDirectory({
    dir: path.dirname(first.outfile),
    port: options.port ?? 4174,
    reload: true,
  }).catch((err: unknown) => {
    const message = err instanceof Error ? err.message : String(err)
    throw new Error(
      `cannot start the webview server on port ${options.port ?? 4174}: ${message}\n` +
        '  Cause: another process owns the port.\n' +
        '  Fix: close it or pass --port <port>.\n' +
        `  Docs: https://github.com/devansharora18/tardis-ts/blob/main/site/docs/content/reference/errors.md#port-in-use`
    )
  })
  console.log(`tardis-ts: webview at ${server.url}`)

  child = spawn(binary, webviewRunArgs(server.url, options), { stdio: 'inherit' })
  child.once('exit', (code) => {
    if (!stopping) {
      console.log(`tardis-ts: app exited (${code ?? 0}); watching for changes`)
    }
  })

  const watcher = chokidar.watch(['**/*.tsx', '**/*.ts'], {
    cwd,
    ignoreInitial: true,
    ignored: ['**/node_modules/**', '**/dist/**', '**/native/**'],
  })
  let timer: ReturnType<typeof setTimeout> | null = null
  watcher.on('all', () => {
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => void build(), 120)
  })
  console.log('tardis-ts: watching for changes (ctrl-c to stop)')

  await new Promise<void>((resolve) => {
    const stop = (): void => {
      if (stopping) return
      stopping = true
      if (timer) clearTimeout(timer)
      void watcher.close()
      child?.kill('SIGTERM')
      void server.close().then(() => resolve())
    }
    process.once('SIGINT', stop)
    process.once('SIGTERM', stop)
  })
}

async function devWeb(cwd: string, options: DevOptions): Promise<void> {
  const first = await buildApp(cwd, { ...options, target: 'web' })
  const dir = path.dirname(first.outfile)
  const server = await serveDirectory({
    dir,
    port: options.port ?? 4173,
    reload: true,
  })
  console.log(`tardis-ts: web preview at ${server.url}`)

  let stopping = false
  let building = false
  let again = false

  const rebuild = async (): Promise<void> => {
    if (building || stopping) {
      again = true
      return
    }
    building = true
    try {
      const built = await buildApp(cwd, { ...options, target: 'web' })
      if (stopping) return
      server.bump()
      console.log(
        `tardis-ts: built ${path.relative(cwd, built.outfile)} (${built.bytes} bytes)`
      )
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err)
      console.error(
        `tardis-ts: build failed.\n` +
          `  Cause: the TSX bundle did not compile.\n` +
          `  Fix: fix the first compiler error, then save again.\n` +
          `  Docs: https://github.com/devansharora18/tardis-ts/blob/main/site/docs/content/reference/errors.md#build-failed\n` +
          message
      )
    } finally {
      building = false
      if (again && !stopping) {
        again = false
        void rebuild()
      }
    }
  }

  const watcher = chokidar.watch(['**/*.tsx', '**/*.ts'], {
    cwd,
    ignoreInitial: true,
    ignored: ['**/node_modules/**', '**/dist/**', '**/native/**'],
  })
  let timer: ReturnType<typeof setTimeout> | null = null
  watcher.on('all', () => {
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => void rebuild(), 120)
  })
  console.log('tardis-ts: watching for changes (ctrl-c to stop)')

  await new Promise<void>((resolve) => {
    const stop = (): void => {
      if (stopping) return
      stopping = true
      if (timer) clearTimeout(timer)
      void watcher.close()
      void server.close().then(() => resolve())
    }
    process.once('SIGINT', stop)
    process.once('SIGTERM', stop)
  })
}
