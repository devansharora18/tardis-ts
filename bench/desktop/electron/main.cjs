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
// Xvfb has no usable GPU; the Vello window path is CPU as well, so compare CPU.
app.disableHardwareAcceleration()

app.whenReady().then(async () => {
  const window = new BrowserWindow({
    width: 1280,
    height: 800,
    show: true,
    webPreferences: { backgroundThrottling: false },
  })

  try {
    await window.loadFile(path.join(__dirname, '..', 'dist', 'index.html'))
    const deadline = Date.now() + 10000
    let rows = 0
    while (Date.now() < deadline) {
      rows = await window.webContents.executeJavaScript(
        "document.querySelectorAll('[data-row]').length",
      )
      if (rows === 1000) break
      await new Promise((resolve) => setTimeout(resolve, 10))
    }
    if (rows !== 1000) throw new Error(`rows did not render: ${rows}`)
    const image = await window.webContents.capturePage()
    fs.writeFileSync(out, image.toPNG())
    app.exit(0)
  } catch (error) {
    console.error(error)
    app.exit(1)
  }
})
