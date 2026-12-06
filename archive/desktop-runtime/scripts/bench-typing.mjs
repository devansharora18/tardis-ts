// Measure keystroke-to-paint latency on the same React typing app running on
// Tardis and Electron. An external X11 harness injects keys with XTEST and
// polls the status line, so display presentation is included for both hosts.
import { spawn, spawnSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(fileURLToPath(new URL('..', import.meta.url)))
const rounds = Number(process.env.BENCH_ROUNDS ?? 3)
const keys = Number(process.env.BENCH_KEYS ?? 30)
const display = process.env.DISPLAY

if (!display) {
  console.error('DISPLAY is required')
  process.exit(1)
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

function startTardis() {
  return spawn(process.execPath, ['bin/tardis.mjs', 'bench/typing/app.mjs'], {
    cwd: root,
    env: { ...process.env, WINIT_UNIX_BACKEND: 'x11' },
    stdio: ['ignore', 'ignore', 'pipe'],
    detached: true,
  })
}

function startElectron() {
  const env = {
    ...process.env,
    XDG_SESSION_TYPE: 'x11',
    XDG_SESSION_DESKTOP: 'x11',
    DESKTOP_SESSION: 'x11',
    ELECTRON_OZONE_PLATFORM_HINT: 'x11',
  }
  delete env.WAYLAND_DISPLAY
  delete env.WAYLAND_SOCKET
  delete env.XAUTHORITY
  return spawn(path.join(root, 'node_modules/electron/dist/electron'), ['bench/typing/electron/main.cjs'], {
    cwd: root,
    env,
    stdio: ['ignore', 'ignore', 'pipe'],
    detached: true,
  })
}

function stop(child) {
  try {
    process.kill(-child.pid, 'SIGKILL')
  } catch {
    try {
      child.kill('SIGKILL')
    } catch {
      // already gone
    }
  }
}

function measure(title) {
  const result = spawnSync(
    'python3',
    [path.join(root, 'scripts/x11-typing.py'), '--title', title, '--keys', String(keys)],
    { cwd: root, env: { ...process.env, DISPLAY: display }, encoding: 'utf8', timeout: 60000 },
  )
  if (result.status !== 0) throw new Error(result.stderr || result.stdout || `x11 harness failed for ${title}`)
  try {
    return JSON.parse(result.stdout)
  } catch {
    throw new Error(`bad harness output: ${result.stdout}`)
  }
}

async function runHost(name, start, title, waitMs) {
  const samples = []
  for (let round = 1; round <= rounds; round++) {
    const child = start()
    let stderr = ''
    child.stderr.on('data', (chunk) => {
      stderr += chunk
    })
    await sleep(waitMs)
    try {
      const result = measure(title)
      samples.push(result)
      console.error(`  ${name} round ${round}: median ${result.median_ms} ms (${result.samples}/${keys})`)
    } catch (error) {
      console.error(`  ${name} round ${round}: ${error.message}`)
      if (stderr.trim()) console.error(stderr.trim().split('\n').slice(-3).join('\n'))
      samples.push({ error: error.message })
    } finally {
      stop(child)
      await sleep(600)
    }
  }
  const ok = samples.filter((sample) => sample.median_ms != null)
  const all = ok.flatMap((sample) => sample.latencies_ms)
  all.sort((a, b) => a - b)
  return {
    host: name,
    rounds: samples.length,
    ok: ok.length,
    median_ms: all.length ? Number((all[Math.floor(all.length / 2)]).toFixed(2)) : null,
    p95_ms: all.length ? Number((all[Math.min(all.length - 1, Math.floor(all.length * 0.95))]).toFixed(2)) : null,
    per_round: samples,
  }
}

const results = []
console.error(`typing latency · ${display} · ${rounds} rounds × ${keys} keys`)
results.push(await runHost('tardis', startTardis, 'Tardis', 3000))
results.push(await runHost('electron', startElectron, 'tardis-typing', 4000))
console.log(JSON.stringify(results, null, 2))
