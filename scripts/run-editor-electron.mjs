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
}

if (process.env.TARDIS_FORCE_X11 === '1') {
  Object.assign(env, {
    XDG_SESSION_TYPE: 'x11',
    XDG_SESSION_DESKTOP: 'x11',
    DESKTOP_SESSION: 'x11',
    ELECTRON_OZONE_PLATFORM_HINT: 'x11',
  })
  delete env.WAYLAND_DISPLAY
  delete env.WAYLAND_SOCKET
} else if (env.WAYLAND_DISPLAY) {
  env.ELECTRON_OZONE_PLATFORM_HINT = 'wayland'
} else {
  env.ELECTRON_OZONE_PLATFORM_HINT = 'auto'
}

if (!env.DISPLAY && !env.WAYLAND_DISPLAY) {
  console.error('No DISPLAY or WAYLAND_DISPLAY. Start a desktop session or set TARDIS_FORCE_X11=1 with DISPLAY.')
  process.exit(1)
}

const args = ['examples/editor/electron/main.mjs']
if (process.env.TARDIS_FORCE_X11 === '1') {
  args.unshift('--ozone-platform=x11')
} else if (env.WAYLAND_DISPLAY) {
  args.unshift('--ozone-platform=wayland')
}

const child = spawn(
  path.join(root, 'node_modules/electron/dist/electron'),
  args,
  { cwd: root, env, stdio: 'inherit' },
)
child.on('exit', (code) => {
  rmSync(workspace, { recursive: true, force: true })
  process.exit(code ?? 0)
})
