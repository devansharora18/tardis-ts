// Benchmark the compiled TSX runtime: build a list app, then measure
// spawn→READY, external X11 capture, RSS/PSS and typing latency.
import { spawn, spawnSync } from 'node:child_process'
import { chmodSync, copyFileSync, readFileSync, rmSync, statSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(fileURLToPath(new URL('..', import.meta.url)))
const runs = Number(process.env.BENCH_RUNS ?? 5)
const rounds = Number(process.env.BENCH_ROUNDS ?? 3)
const keys = Number(process.env.BENCH_KEYS ?? 30)
const clicks = Number(process.env.BENCH_CLICKS ?? 8)
const display = process.env.DISPLAY
if (!display) {
  console.error('DISPLAY is required')
  process.exit(1)
}
const env = { ...process.env, WINIT_UNIX_BACKEND: 'x11' }
delete env.WAYLAND_DISPLAY
delete env.WAYLAND_SOCKET

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

function build(fixture, out) {
  const result = spawnSync(
    'cargo',
    ['run', '--release', '--manifest-path', 'compiler/Cargo.toml', '--', 'build', fixture, '--out', out],
    { cwd: root, env, encoding: 'utf8', timeout: 600000 },
  )
  if (result.status !== 0) throw new Error(result.stderr || result.stdout)
  const lines = result.stdout.trim().split('\n')
  const built = lines[lines.length - 1]
  const unique = `/tmp/tardis-compiled-${path.basename(out)}-${process.pid}`
  copyFileSync(built, unique)
  chmodSync(unique, 0o755)
  return unique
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
    // PSS is optional.
  }
  return { rss, pss }
}

function sampler(pid) {
  let peakRss = 0
  let peakPss = 0
  const sample = () => {
    const memory = memoryKb(pid)
    if (!memory) return
    peakRss = Math.max(peakRss, memory.rss)
    peakPss = Math.max(peakPss, memory.pss)
  }
  sample()
  const timer = setInterval(sample, 5)
  return {
    stop() {
      clearInterval(timer)
      sample()
      return { rss: peakRss, pss: peakPss }
    },
  }
}

function kill(child) {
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

function median(values) {
  const sorted = [...values].sort((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2
}

async function desktopRun(binary, index) {
  const out = `/tmp/tardis-compiled-${process.pid}-${index}.png`
  rmSync(out, { force: true })
  const started = performance.now()
  const child = spawn(binary, [], {
    cwd: root,
    env: { ...env, TARDIS_READY: '1' },
    stdio: ['ignore', 'pipe', 'pipe'],
    detached: true,
  })
  let ready = null
  let stdout = ''
  let stderr = ''
  child.stdout.on('data', (chunk) => {
    stdout += chunk
    if (ready === null && stdout.includes('READY')) ready = Number((performance.now() - started).toFixed(1))
  })
  child.stderr.on('data', (chunk) => {
    stderr += chunk
  })
  const sample = sampler(child.pid)
  const deadline = performance.now() + 15000
  while (ready === null && performance.now() < deadline) await sleep(20)
  await sleep(100)
  const captureResult = spawnSync(
    'python3',
    [path.join(root, 'scripts/x11-capture.py'), '--title', 'Tardis', '--out', out],
    { cwd: root, env, encoding: 'utf8', timeout: 15000 },
  )
  const capture = Number((performance.now() - started).toFixed(1))
  const memory = sample.stop()
  kill(child)
  await sleep(250)
  let bytes = 0
  try {
    bytes = statSync(out).size
  } catch {
    // capture failed
  }
  rmSync(out, { force: true })
  return {
    ready_ms: ready,
    capture_ms: capture,
    peak_rss_mb: Number((memory.rss / 1024).toFixed(1)),
    peak_pss_mb: Number((memory.pss / 1024).toFixed(1)),
    png_bytes: bytes,
    exit_code: captureResult.status,
    stderr: (stderr + (captureResult.stderr ?? '')).trim(),
  }
}

async function typingRun(binary) {
  const child = spawn(binary, [], {
    cwd: root,
    env,
    stdio: ['ignore', 'ignore', 'pipe'],
    detached: true,
  })
  let stderr = ''
  child.stderr.on('data', (chunk) => {
    stderr += chunk
  })
  const sample = sampler(child.pid)
  await sleep(1500)
  const result = spawnSync(
    'python3',
    [
      path.join(root, 'scripts/x11-typing.py'),
      '--title', 'Tardis',
      '--click-x', '100',
      '--click-y', '100',
      '--sample-x', '20',
      '--sample-y', '190',
      '--sample-w', '300',
      '--sample-h', '30',
      '--keys', String(keys),
    ],
    { cwd: root, env, encoding: 'utf8', timeout: 60000 },
  )
  const memory = sample.stop()
  kill(child)
  await sleep(250)
  let parsed = null
  try {
    parsed = JSON.parse(result.stdout)
  } catch {
    // leave null
  }
  return {
    ...parsed,
    peak_rss_mb: Number((memory.rss / 1024).toFixed(1)),
    peak_pss_mb: Number((memory.pss / 1024).toFixed(1)),
    stderr: stderr.trim(),
  }
}

const listOut = `/tmp/tardis-compiled-list-${process.pid}`
const typingOut = `/tmp/tardis-compiled-typing-${process.pid}`
const listBinary = build('compiler/fixtures/list.tsx', listOut)
const typingBinary = build('compiler/fixtures/typing.tsx', typingOut)

const desktop = []
for (let index = 0; index < runs; index++) {
  const sample = await desktopRun(listBinary, index)
  desktop.push(sample)
  console.error(
    `compiled ${index + 1}/${runs}: ready ${sample.ready_ms} ms, capture ${sample.capture_ms} ms, ` +
      `${sample.peak_rss_mb} MB RSS`,
  )
}

async function clickRun(binary) {
  const child = spawn(binary, [], {
    cwd: root,
    env,
    stdio: ['ignore', 'ignore', 'pipe'],
    detached: true,
  })
  let stderr = ''
  child.stderr.on('data', (chunk) => {
    stderr += chunk
  })
  const sample = sampler(child.pid)
  await sleep(1500)
  const result = spawnSync(
    'python3',
    [
      path.join(root, 'scripts/x11-typing.py'),
      '--title', 'Tardis',
      '--clicks', String(clicks),
      '--click-x', '210',
      '--click-y', '28',
      '--sample-x', '170',
      '--sample-y', '16',
      '--sample-w', '90',
      '--sample-h', '24',
    ],
    { cwd: root, env, encoding: 'utf8', timeout: 60000 },
  )
  const memory = sample.stop()
  kill(child)
  await sleep(250)
  let parsed = null
  try {
    parsed = JSON.parse(result.stdout)
  } catch {
    // leave null
  }
  return {
    ...parsed,
    peak_rss_mb: Number((memory.rss / 1024).toFixed(1)),
    peak_pss_mb: Number((memory.pss / 1024).toFixed(1)),
    stderr: (stderr + (result.stderr ?? '')).trim(),
  }
}

const typing = []
for (let index = 0; index < rounds; index++) {
  const sample = await typingRun(typingBinary)
  typing.push(sample)
  console.error(
    `compiled typing ${index + 1}/${rounds}: ${sample.median_ms} ms, ${sample.peak_rss_mb} MB RSS`,
  )
}

const click = []
for (let index = 0; clicks > 0 && index < rounds; index++) {
  const sample = await clickRun(listBinary)
  click.push(sample)
  console.error(
    `compiled click ${index + 1}/${rounds}: ${sample.median_ms} ms, ${sample.peak_rss_mb} MB RSS`,
  )
}

const okDesktop = desktop.filter((sample) => sample.exit_code === 0 && sample.png_bytes > 0)
const okTyping = typing.filter((sample) => sample.median_ms != null)
const okClick = click.filter((sample) => sample.median_ms != null)
const allClickLatencies = okClick.flatMap((sample) => sample.latencies_ms ?? []).sort((a, b) => a - b)
const allLatencies = okTyping.flatMap((sample) => sample.latencies_ms ?? []).sort((a, b) => a - b)

console.log(
  JSON.stringify(
    {
      runs,
      rounds,
      keys,
      list_binary: listBinary,
      typing_binary: typingBinary,
      desktop: {
        runs: desktop.length,
        ok: okDesktop.length,
        ready_ms: okDesktop.length ? Number(median(okDesktop.map((sample) => sample.ready_ms)).toFixed(1)) : null,
        capture_ms: okDesktop.length ? Number(median(okDesktop.map((sample) => sample.capture_ms)).toFixed(1)) : null,
        peak_rss_mb: okDesktop.length ? Number(median(okDesktop.map((sample) => sample.peak_rss_mb)).toFixed(1)) : null,
        peak_pss_mb: okDesktop.length ? Number(median(okDesktop.map((sample) => sample.peak_pss_mb)).toFixed(1)) : null,
        png_bytes: okDesktop.length ? median(okDesktop.map((sample) => sample.png_bytes)) : null,
        samples: desktop,
      },
      click: {
        rounds: click.length,
        ok: okClick.length,
        median_ms: allClickLatencies.length ? Number(median(allClickLatencies).toFixed(2)) : null,
        p95_ms: allClickLatencies.length
          ? Number(allClickLatencies[Math.min(allClickLatencies.length - 1, Math.floor(allClickLatencies.length * 0.95))].toFixed(2))
          : null,
        peak_rss_mb: okClick.length ? Number(median(okClick.map((sample) => sample.peak_rss_mb)).toFixed(1)) : null,
        peak_pss_mb: okClick.length ? Number(median(okClick.map((sample) => sample.peak_pss_mb)).toFixed(1)) : null,
        samples: click,
      },
      typing: {
        rounds: typing.length,
        ok: okTyping.length,
        median_ms: allLatencies.length ? Number(median(allLatencies).toFixed(2)) : null,
        p95_ms: allLatencies.length
          ? Number(allLatencies[Math.min(allLatencies.length - 1, Math.floor(allLatencies.length * 0.95))].toFixed(2))
          : null,
        peak_rss_mb: okTyping.length ? Number(median(okTyping.map((sample) => sample.peak_rss_mb)).toFixed(1)) : null,
        peak_pss_mb: okTyping.length ? Number(median(okTyping.map((sample) => sample.peak_pss_mb)).toFixed(1)) : null,
        samples: typing,
      },
    },
    null,
    2,
  ),
)
if (
  okDesktop.length !== desktop.length ||
  okTyping.length !== typing.length ||
  (clicks > 0 && okClick.length !== click.length)
) process.exit(1)
