import { spawn } from 'node:child_process'
import path from 'node:path'
import { buildApp, type BuildOptions } from './build'
import { readAppConfig } from '../lib/config'
import { findEntry, findNativeBinary, nativeFeatures } from '../lib/native'
import { serveDirectory } from '../lib/server'

export interface RunOptions extends BuildOptions {
  width?: number
  height?: number
  scale?: number
  backend?: string
  /** Force the desktop webview or the native renderer; `undefined` follows tardis.json. */
  webview?: boolean
  port?: number
}

export function nativeRunArgs(outfile: string, options: RunOptions): string[] {
  const args = [
    '--bundle',
    outfile,
    '--width',
    String(options.width ?? 800),
    '--height',
    String(options.height ?? 600),
  ]
  if (options.scale !== undefined) args.push('--scale', String(options.scale))
  if (options.backend) args.push('--backend', options.backend)
  if (options.title) args.push('--title', options.title)
  return args
}

export function webviewRunArgs(url: string, options: RunOptions): string[] {
  const args = [
    '--webview',
    url,
    '--width',
    String(options.width ?? 800),
    '--height',
    String(options.height ?? 600),
  ]
  if (options.title) args.push('--title', options.title)
  return args
}

function waitForChild(binary: string, args: string[]): Promise<number> {
  return new Promise<number>((resolve, reject) => {
    const child = spawn(binary, args, { stdio: 'inherit' })
    const stop = (): void => {
      child.kill('SIGTERM')
    }
    process.once('SIGINT', stop)
    process.once('SIGTERM', stop)
    child.once('error', reject)
    child.once('exit', (code) => {
      process.removeListener('SIGINT', stop)
      process.removeListener('SIGTERM', stop)
      resolve(code ?? 0)
    })
  })
}

async function runWebview(
  cwd: string,
  entry: string,
  options: RunOptions
): Promise<number> {
  const binary = findNativeBinary(cwd)
  if (!nativeFeatures(binary).includes('webview')) {
    throw new Error(
      'This native binary has no webview host.\n' +
        '  Cause: --webview needs a binary built with the webview feature.\n' +
        '  Fix: npm run build:native:webview, or use the native renderer.\n' +
        `  Docs: https://github.com/devansharora18/tardis-ts/blob/main/site/docs/content/reference/errors.md#webview-missing`
    )
  }
  const built = await buildApp(cwd, {
    ...options,
    entry,
    target: 'web',
    out: path.resolve(cwd, 'dist/webview/app.js'),
  })
  const server = await serveDirectory({
    dir: path.dirname(built.outfile),
    port: options.port ?? 4174,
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
  try {
    return await waitForChild(binary, webviewRunArgs(server.url, options))
  } finally {
    await server.close()
  }
}

export async function runApp(
  cwd = process.cwd(),
  options: RunOptions = {}
): Promise<number> {
  const entry = findEntry(cwd, options.entry)
  const config = readAppConfig(entry)
  const webview = options.webview ?? config.desktop === 'webview'
  const width = options.width ?? config.width ?? 800
  const height = options.height ?? config.height ?? 600
  const title = options.title ?? config.title

  if (webview) {
    return runWebview(cwd, entry, { ...options, width, height, title })
  }

  const built = await buildApp(cwd, {
    ...options,
    entry,
    target: 'native',
  })
  const binary = findNativeBinary(cwd)
  const args = nativeRunArgs(built.outfile, { ...options, width, height, title })
  return await waitForChild(binary, args)
}
