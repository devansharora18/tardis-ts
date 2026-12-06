// Benchmark Dioxus Native on the same Blitz + Vello CPU stack as Tardis.
// Startup/capture uses an external X11 screenshot because Dioxus Native does
// not expose a framebuffer API. Typing uses the same XTEST harness as Tardis.
import { spawn, spawnSync } from 'node:child_process'
import { readFileSync, rmSync, statSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(fileURLToPath(new URL('..', import.meta.url)))
const runs = Number(process.env.BENCH_RUNS ?? 5)
const rounds = Number(process.env.BENCH_ROUNDS ?? 3)
const keys = Number(process.env.BENCH_KEYS ?? 30)
const display = process.env.DISPLAY

if (!display) {
  console.error('DISPLAY is required')
  process.exit(1)
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const desktopBin = path.join(root, 'bench/desktop/dioxus/target/release/tardis-bench-dioxus')
const typingBin = path.join(root, 'bench/typing/dioxus/target/release/tardis-typing-dioxus')
const env = { ...process.env, WINIT_UNIX_BACKEND: 'x11' }
delete env.WAYLAND_DISPLAY
delete env.WAYLAND_SOCKET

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

function memorySampler(pid) {
  let peakRss = 0
  let peakPss = 0
  const sample = () => {
    for (const current of processTree(pid)) {
      const memory = memoryKb(current)
      if (!memory) continue
      peakRss = Math.max(peakRss, memory.rss)
      peakPss = Math.max(peakPss, memory.pss)
    }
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

async function desktopRun(index) {
  const out = `/tmp/tardis-dioxus-${process.pid}-${index}.png`
  rmSync(out, { force: true })
  const started = performance.now()
  const child = spawn(desktopBin, [], {
    cwd: root,
    env,
    stdio: ['ignore', 'pipe', 'pipe'],
    detached: true,
  })
  let stderr = ''
  let stdout = ''
  let readyMs = null
  child.stdout.on('data', (chunk) => {
    stdout += chunk
    if (readyMs === null && stdout.includes('READY')) readyMs = Number((performance.now() - started).toFixed(1))
  })
  child.stderr.on('data', (chunk) => {
    stderr += chunk
  })
  const sampler = memorySampler(child.pid)
  const deadline = performance.now() + 15000
  while (readyMs === null && performance.now() < deadline) await sleep(20)
  await sleep(100)
  const capture = spawnSync(
    'python3',
    [path.join(root, 'scripts/x11-capture.py'), '--title', 'Dioxus Native', '--out', out],
    { cwd: root, env, encoding: 'utf8', timeout: 15000 },
  )
  const captureMs = Number((performance.now() - started).toFixed(1))
  const memory = sampler.stop()
  kill(child)
  await sleep(300)
  let pngBytes = 0
  try {
    pngBytes = statSync(out).size
  } catch {
    // capture failed
  }
  rmSync(out, { force: true })
  return {
    ready_ms: readyMs,
    capture_ms: captureMs,
    peak_rss_mb: Number((memory.rss / 1024).toFixed(1)),
    peak_pss_mb: Number((memory.pss / 1024).toFixed(1)),
    png_bytes: pngBytes,
    exit_code: capture.status,
    stderr: (stderr + (capture.stderr ?? '')).trim(),
  }
}

async function typingRun() {
  const child = spawn(typingBin, [], {
    cwd: root,
    env,
    stdio: ['ignore', 'ignore', 'pipe'],
    detached: true,
  })
  let stderr = ''
  child.stderr.on('data', (chunk) => {
    stderr += chunk
  })
  const sampler = memorySampler(child.pid)
  await sleep(2000)
  const result = spawnSync(
    'python3',
    [path.join(root, 'scripts/x11-typing.py'), '--title', 'Dioxus Typing', '--keys', String(keys)],
    { cwd: root, env, encoding: 'utf8', timeout: 60000 },
  )
  const memory = sampler.stop()
  kill(child)
  await sleep(300)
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

const desktop = []
for (let index = 0; index < runs; index++) {
  const sample = await desktopRun(index)
  desktop.push(sample)
  console.error(
    `dioxus native ${index + 1}/${runs}: ready ${sample.ready_ms} ms, capture ${sample.capture_ms} ms, ` +
      `${sample.peak_rss_mb} MB RSS, ${sample.png_bytes} B`,
  )
}

const typing = []
for (let index = 0; index < rounds; index++) {
  const sample = await typingRun()
  typing.push(sample)
  console.error(
    `dioxus typing ${index + 1}/${rounds}: ${sample.median_ms} ms, ${sample.peak_rss_mb} MB RSS`,
  )
}

const okDesktop = desktop.filter((sample) => sample.exit_code === 0 && sample.png_bytes > 0)
const okTyping = typing.filter((sample) => sample.median_ms != null)
const allLatencies = okTyping.flatMap((sample) => sample.latencies_ms ?? []).sort((a, b) => a - b)

console.log(
  JSON.stringify(
    {
      runs,
      rounds,
      keys,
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
if (okDesktop.length !== desktop.length || okTyping.length !== typing.length) process.exit(1)
