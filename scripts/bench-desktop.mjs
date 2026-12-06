// Spawn the Tardis desktop runner on the shared benchmark app and record
// startup-to-exit time and peak RSS. This is the Tardis side only; Electron and
// Tauri runs are added by the external benchmark harness.
import { spawn } from 'node:child_process'
import { readFileSync, rmSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(fileURLToPath(new URL('..', import.meta.url)))
const out = `/tmp/tardis-bench-${process.pid}.png`
const start = performance.now()
const child = spawn(
  process.execPath,
  [path.join(root, 'bin/tardis.mjs'), 'bench/desktop/app.mjs', '--screenshot', out, '--frames', '10'],
  { cwd: root, env: { ...process.env, WINIT_UNIX_BACKEND: 'x11' }, stdio: ['ignore', 'pipe', 'pipe'] },
)

let peakKb = 0
const sample = setInterval(() => {
  try {
    const status = readFileSync(`/proc/${child.pid}/status`, 'utf8')
    const match = status.match(/^VmRSS:\s+(\d+) kB/m)
    if (match) peakKb = Math.max(peakKb, Number(match[1]))
  } catch {
    // process exited
  }
}, 10)

let stderr = ''
child.stderr.on('data', (chunk) => {
  stderr += chunk
})

const code = await new Promise((resolve) => child.on('exit', resolve))
clearInterval(sample)
const elapsed = performance.now() - start
const png = readFileSync(out)
rmSync(out, { force: true })
console.log(
  JSON.stringify(
    {
      app: 'bench/desktop/app.mjs',
      rows: 1000,
      exit_code: code,
      startup_ms: Number(elapsed.toFixed(1)),
      peak_rss_mb: Number((peakKb / 1024).toFixed(1)),
      png_bytes: png.length,
      stderr: stderr.trim(),
    },
    null,
    2,
  ),
)
if (code !== 0) process.exit(1)
