import fs from 'node:fs'
import path from 'node:path'

export interface AppConfig {
  /** Desktop host: the native renderer or the web build in a system WebView. */
  desktop?: 'native' | 'webview'
  width?: number
  height?: number
  title?: string
}

/** Reads `tardis.json` next to the app entry. */
export function readAppConfig(entry: string): AppConfig {
  const file = path.join(path.dirname(entry), 'tardis.json')
  if (!fs.existsSync(file)) return {}
  const config = JSON.parse(fs.readFileSync(file, 'utf8')) as AppConfig
  if (
    config.desktop !== undefined &&
    config.desktop !== 'native' &&
    config.desktop !== 'webview'
  ) {
    throw new Error(`${file}: desktop must be "native" or "webview"`)
  }
  return config
}
