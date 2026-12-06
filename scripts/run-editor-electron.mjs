// Launch the Electron host for the shared editor with an isolated workspace.
import { spawn } from 'node:child_process'
import { cpSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(fileURLToPath(new URL('..', import.meta.url)))
const workspace = mkdtempSync(path.join(tmpdir(), 'tardis-editor-electron-'))
cpSync(path.join(root, 'examples/editor/workspace'), workspace, { recursive: true })

const env = {
  ...process.env,
  TARDIS_EDITOR_ROOT: workspace,
  XDG_SESSION_TYPE: 'x11',
  XDG_SESSION_DESKTOP: 'x11',
  DESKTOP_SESSION: 'x11',
  ELECTRON_OZONE_PLATFORM_HINT: 'x11',
}
delete env.WAYLAND_DISPLAY
delete env.WAYLAND_SOCKET
delete env.XAUTHORITY

const child = spawn(
  path.join(root, 'node_modules/electron/dist/electron'),
  ['examples/editor/electron/main.mjs'],
  { cwd: root, env, stdio: 'inherit' },
)
child.on('exit', (code) => {
  rmSync(workspace, { recursive: true, force: true })
  process.exit(code ?? 0)
})
