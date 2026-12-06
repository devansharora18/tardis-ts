// Compare desktop hosts on one React app: Tardis imports the app module and
// renders it through NativeWindow; Electron loads a Vite browser bundle of the
// same module; Tauri embeds that bundle in a WebKitGTK window. Each host writes
// a PNG of the 1k-row page and exits.
import { spawn, spawnSync } from 'node:child_process'
import { readFileSync, rmSync, statSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(fileURLToPath(new URL('..', import.meta.url)))
const runs = Number(process.env.BENCH_RUNS ?? 5)
const only = process.env.BENCH_HOST?.split(',').filter(Boolean)
const cold = process.env.BENCH_COLD === '1'

const hosts = {
  tardis: {
    command: process.execPath,
    args: ['bin/tardis.mjs', 'bench/desktop/app.mjs', '--screenshot', '', '--frames', '2'],
    env: { NODE_ENV: 'production', WINIT_UNIX_BACKEND: 'x11' },
    paths: ['bin/tardis.mjs', 'packages/react', 'node/tardis.node', 'bench/desktop/app.mjs', 'node_modules/react', 'node_modules/react-reconciler', 'node_modules/scheduler'],
    png: true,
  },
  'tardis-appimage': {
    command: path.join(root, 'bench/desktop/tardis-bench.AppImage'),
    args: ['--screenshot', '', '--frames', '2'],
    env: { NODE_ENV: 'production', WINIT_UNIX_BACKEND: 'x11' },
    paths: ['bench/desktop/tardis-bench.AppImage'],
    png: true,
  },
  'tardis-packaged': {
    command: path.join(root, 'bench/desktop/pack/tardis'),
    args: ['--screenshot', '', '--frames', '2'],
    env: { NODE_ENV: 'production', WINIT_UNIX_BACKEND: 'x11' },
    paths: ['bench/desktop/pack'],
    png: true,
  },
  electron: {
    command: path.join(root, 'node_modules/electron/dist/electron'),
    args: ['bench/desktop/electron/main.cjs'],
    env: {
      ELECTRON_DISABLE_SECURITY_WARNINGS: '1',
      XDG_SESSION_TYPE: 'x11',
      XDG_SESSION_DESKTOP: 'x11',
      DESKTOP_SESSION: 'x11',
      ELECTRON_OZONE_PLATFORM_HINT: 'x11',
    },
    paths: ['node_modules/electron/dist'],
    png: true,
  },
  tauri: {
    command: path.join(root, 'bench/desktop/tauri/src-tauri/target/release/tardis-bench-tauri'),
    args: [],
    env: {
      GDK_BACKEND: 'x11',
      WEBKIT_DISABLE_COMPOSITING_MODE: '1',
      WEBKIT_DISABLE_DMABUF_RENDERER: '1',
    },
    paths: ['bench/desktop/tauri/src-tauri/target/release/tardis-bench-tauri'],
    png: true,
  },
}

const EVICT = `
import os, sys
for root in sys.argv[1:]:
    if os.path.isdir(root):
        files = [os.path.join(d, f) for d, _, names in os.walk(root) for f in names]
    else:
        files = [root]
    for file in files:
        try:
            fd = os.open(file, os.O_RDONLY)
            os.posix_fadvise(fd, 0, 0, os.POSIX_FADV_DONTNEED)
            os.close(fd)
        except OSError:
            pass
`

function evict(paths) {
  spawnSync('python3', ['-c', EVICT, ...paths], { stdio: 'ignore' })
}

function childrenOf(pid) {
  try {
    const text = readFileSync(`/proc/${pid}/task/${pid}/children`, 'utf8').trim()
    return text ? text.split(/\s+/).map(Number) : []
  } catch {
    return []
  }
}

function processTree(pid) {
  const seen = new Set()
  const queue = [pid]
  while (queue.length) {
    const current = queue.pop()
    if (!current || seen.has(current)) continue
    seen.add(current)
    queue.push(...childrenOf(current))
  }
  return [...seen]
}

function memoryKb(pid) {
  let rss = 0
  let pss = 0
  try {
    const status = readFileSync(`/proc/${pid}/status`, 'utf8')
    rss = Number(status.match(/^VmRSS:\s+(\d+) kB/m)?.[1] ?? 0)
  } catch {
    return null
  }
  try {
    const rollup = readFileSync(`/proc/${pid}/smaps_rollup`, 'utf8')
    pss = Number(rollup.match(/^Pss:\s+(\d+) kB/m)?.[1] ?? 0)
  } catch {
    // PSS is optional; RSS is always available for a live process.
  }
  return { rss, pss }
}

function runHost(name, host) {
  return new Promise((resolve) => {
    const out = `/tmp/tardis-bench-${name}-${process.pid}-${Date.now()}.png`
    const args = host.args.map((arg) => (arg === '' ? out : arg))
    const env = { ...process.env, ...host.env, ...(host.png ? { BENCH_OUT: out } : {}) }
    rmSync(out, { force: true })
    if (cold) evict((host.paths ?? []).map((file) => path.resolve(root, file)))
    const started = performance.now()
    const startedEpoch = Date.now()
    const child = spawn(host.command, args, {
      cwd: root,
      env,
      stdio: ['ignore', 'ignore', 'pipe'],
    })

    let peakRss = 0
    let peakPss = 0
    let peakProcesses = 0
    let stderr = ''
    let timedOut = false
    child.stderr.on('data', (chunk) => {
      stderr += chunk
    })

    const killTimer = setTimeout(() => {
      timedOut = true
      child.kill('SIGKILL')
    }, 30000)

    const sample = setInterval(() => {
      const tree = processTree(child.pid)
      let rss = 0
      let pss = 0
      for (const pid of tree) {
        const memory = memoryKb(pid)
        if (!memory) continue
        rss += memory.rss
        pss += memory.pss
      }
      peakRss = Math.max(peakRss, rss)
      peakPss = Math.max(peakPss, pss)
      peakProcesses = Math.max(peakProcesses, tree.length)
    }, 5)

    child.on('error', (error) => {
      clearInterval(sample)
      clearTimeout(killTimer)
      resolve({ host: name, error: String(error), stderr: stderr.trim() })
    })

    child.on('exit', (code, signal) => {
      clearInterval(sample)
      clearTimeout(killTimer)
      const exitMs = performance.now() - started
      let pngBytes = 0
      let captureMs = null
      try {
        const stat = statSync(out)
        pngBytes = stat.size
        captureMs = stat.mtimeMs - startedEpoch
      } catch {
        // The run failed before writing a capture.
      }
      rmSync(out, { force: true })
      resolve({
        host: name,
        cold,
        exit_code: code,
        signal,
        timed_out: timedOut,
        capture_ms: captureMs === null ? null : Number(captureMs.toFixed(1)),
        exit_ms: Number(exitMs.toFixed(1)),
        peak_rss_mb: Number((peakRss / 1024).toFixed(1)),
        peak_pss_mb: Number((peakPss / 1024).toFixed(1)),
        peak_processes: peakProcesses,
        png_bytes: pngBytes,
        stderr: stderr.trim(),
      })
    })
  })
}

const median = (values) => {
  const sorted = [...values].sort((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2
}

const selected = Object.keys(hosts).filter((name) => !only || only.includes(name))
const results = {}
for (const name of selected) {
  const host = hosts[name]
  if (!host.png) host.args = host.args.filter((arg) => arg !== '')
  if (!exists(host.command)) {
    console.error(`skip ${name}: ${host.command} is missing (npm run bench:tauri:build)`)
    continue
  }
  const samples = []
  for (let index = 0; index < runs; index++) samples.push(await runHost(name, host))
  results[name] = samples
}

function exists(file) {
  try {
    statSync(file)
    return true
  } catch {
    return false
  }
}

const summary = Object.fromEntries(
  Object.entries(results).map(([name, samples]) => {
    const ok = samples.filter((sample) => sample.exit_code === 0)
    return [
      name,
      {
        runs: samples.length,
        ok: ok.length,
        capture_ms: ok.length ? Number(median(ok.map((sample) => sample.capture_ms)).toFixed(1)) : null,
        exit_ms: ok.length ? Number(median(ok.map((sample) => sample.exit_ms)).toFixed(1)) : null,
        peak_rss_mb: ok.length ? Number(median(ok.map((sample) => sample.peak_rss_mb)).toFixed(1)) : null,
        peak_pss_mb: ok.length ? Number(median(ok.map((sample) => sample.peak_pss_mb)).toFixed(1)) : null,
        peak_processes: ok.length ? median(ok.map((sample) => sample.peak_processes)) : null,
        png_bytes: ok.length ? median(ok.map((sample) => sample.png_bytes)) : null,
      },
    ]
  }),
)

console.log(JSON.stringify({ runs, cold, summary, samples: results }, null, 2))
if (Object.values(summary).some((entry) => entry.ok !== entry.runs)) process.exit(1)
