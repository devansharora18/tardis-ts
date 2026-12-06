// Electron host for the shared benchmark app. The parent benchmark samples the
// process tree for RSS; this process only renders, captures and exits.
const { app, BrowserWindow } = require('electron')
const fs = require('node:fs')
const path = require('node:path')

const out = process.env.BENCH_OUT
if (!out) {
  console.error('BENCH_OUT is required')
  process.exit(2)
}

app.commandLine.appendSwitch('no-sandbox')
app.commandLine.appendSwitch('ozone-platform', 'x11')
// Xvfb has no usable GPU; the Vello window path is CPU as well, so compare CPU.
app.disableHardwareAcceleration()

app.whenReady().then(async () => {
  const window = new BrowserWindow({
    width: 1280,
    height: 800,
    show: true,
    autoHideMenuBar: true,
    webPreferences: { backgroundThrottling: false },
  })

  try {
    await window.loadFile(path.join(__dirname, '..', 'dist', 'index.html'))
    window.setMenuBarVisibility(false)
    const deadline = Date.now() + 10000
    let rows = 0
    let ready = false
    while (Date.now() < deadline) {
      const state = await window.webContents.executeJavaScript(
        "({ rows: document.querySelectorAll('[data-row]').length, ready: document.documentElement.dataset.ready === 'true' })",
      )
      rows = state.rows
      ready = state.ready
      if (rows === 1000 && ready) break
      await new Promise((resolve) => setTimeout(resolve, 10))
    }
    if (rows !== 1000 || !ready) throw new Error(`app not ready: rows=${rows} ready=${ready}`)
    const image = await window.webContents.capturePage()
    fs.writeFileSync(out, image.toPNG())
    app.exit(0)
  } catch (error) {
    console.error(error)
    app.exit(1)
  }
})
