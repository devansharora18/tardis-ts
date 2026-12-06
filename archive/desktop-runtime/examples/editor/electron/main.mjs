import { app, BrowserWindow, ipcMain } from 'electron'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  createDir,
  createFile,
  deletePath,
  listWorkspace,
  readText,
  renamePath,
  writeText,
} from '../workspace.mjs'

const here = path.dirname(fileURLToPath(import.meta.url))
const workspace = path.resolve(process.env.TARDIS_EDITOR_ROOT ?? path.join(here, '..', 'workspace'))
const output = process.env.BENCH_OUT

app.commandLine.appendSwitch('no-sandbox')
app.commandLine.appendSwitch('ozone-platform', 'x11')
app.disableHardwareAcceleration()

const result = (fn) => {
  try {
    return { value: fn() }
  } catch (error) {
    return { error: error instanceof Error ? error.message : String(error) }
  }
}

ipcMain.on('workspace:info', (event) => {
  event.returnValue = { value: { name: path.basename(workspace).toUpperCase() } }
})
ipcMain.on('workspace:list', (event) => {
  event.returnValue = result(() => listWorkspace(workspace))
})
ipcMain.on('workspace:read', (event, name) => {
  event.returnValue = result(() => readText(workspace, name))
})
ipcMain.on('workspace:write', (event, { name, text }) => {
  event.returnValue = result(() => writeText(workspace, name, text))
})
ipcMain.on('workspace:create-file', (event, name) => {
  event.returnValue = result(() => createFile(workspace, name))
})
ipcMain.on('workspace:create-dir', (event, name) => {
  event.returnValue = result(() => createDir(workspace, name))
})
ipcMain.on('workspace:rename', (event, { from, to }) => {
  event.returnValue = result(() => renamePath(workspace, from, to))
})
ipcMain.on('workspace:remove', (event, name) => {
  event.returnValue = result(() => deletePath(workspace, name))
})

app.whenReady().then(async () => {
  const window = new BrowserWindow({
    width: 1280,
    height: 800,
    title: 'Tardis Code',
    show: true,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(here, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false,
    },
  })
  await window.loadFile(path.join(here, 'dist', 'index.html'), {
    query: { edit: process.env.TARDIS_EDITOR_EDIT === '1' ? '1' : '0' },
  })
  window.setMenuBarVisibility(false)
  window.show()
  window.focus()

  if (output) {
    const deadline = Date.now() + 10000
    let ready = false
    while (Date.now() < deadline) {
      ready = await window.webContents.executeJavaScript('window.__editorReady === true')
      if (ready) break
      await new Promise((resolve) => setTimeout(resolve, 10))
    }
    if (!ready) {
      console.error('editor did not become ready')
      app.exit(1)
      return
    }
    const image = await window.webContents.capturePage()
    fs.writeFileSync(output, image.toPNG())
    app.exit(0)
  }
})

app.on('window-all-closed', () => app.quit())
