// Electron host for the typing latency app. The window stays open; the
// external harness injects keys and measures the first changed frame.
const { app, BrowserWindow } = require('electron')
const path = require('node:path')

app.commandLine.appendSwitch('no-sandbox')
app.commandLine.appendSwitch('ozone-platform', 'x11')
app.disableHardwareAcceleration()

app.whenReady().then(() => {
  const window = new BrowserWindow({
    width: 1280,
    height: 800,
    show: true,
    autoHideMenuBar: true,
    webPreferences: { backgroundThrottling: false },
  })
  window.loadFile(path.join(__dirname, '..', 'dist', 'index.html')).then(() => {
    window.setMenuBarVisibility(false)
    window.show()
    window.focus()
  })
})

app.on('window-all-closed', () => app.quit())
