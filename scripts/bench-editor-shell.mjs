// Startup and RSS for the same editor UI on Tardis and Electron.
import { spawn } from 'node:child_process'
import { cpSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(fileURLToPath(new URL('..', import.meta.url)))
const runs = Number(process.env.BENCH_RUNS ?? 5)
const workspace = mkdtempSync(path.join(tmpdir(), 'tardis-editor-shell-'))
cpSync(path.join(root, 'examples/editor/workspace'), workspace, { recursive: true })
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

const electronEnv = {
  ...process.env,
  TARDIS_EDITOR_ROOT: workspace,
  XDG_SESSION_TYPE: 'x11',
  XDG_SESSION_DESKTOP: 'x11',
  DESKTOP_SESSION: 'x11',
  ELECTRON_OZONE_PLATFORM_HINT: 'x11',
}
delete electronEnv.WAYLAND_DISPLAY
delete electronEnv.WAYLAND_SOCKET
delete electronEnv.XAUTHORITY

const hosts = {
  tardis: {
    command: path.join(root, 'examples/editor/pack/tardis'),
    args: ['--screenshot', '', '--frames', '2'],
    env: { ...process.env, TARDIS_EDITOR_ROOT: workspace, NODE_ENV: 'production', WINIT_UNIX_BACKEND: 'x11' },
  },
  electron: {
    command: path.join(root, 'node_modules/electron/dist/electron'),
    args: ['examples/editor/electron/main.mjs'],
    env: electronEnv,
  },
}

function childrenOf(pid) {
  try {
    const text = readFileSync(`/proc/${pid}/task/${pid}/children`, 'utf8').trim()
    return text ? text.split(/\s+/).map(Number) : []
  } catch {
    return []
  }
}

function tree(pid) {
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

function memory(pid) {
  try {
    const status = readFileSync(`/proc/${pid}/status`, 'utf8')
    const rss = Number(status.match(/^VmRSS:\s+(\d+) kB/m)?.[1] ?? 0)
    let pss = 0
    try {
      const rollup = readFileSync(`/proc/${pid}/smaps_rollup`, 'utf8')
      pss = Number(rollup.match(/^Pss:\s+(\d+) kB/m)?.[1] ?? 0)
    } catch {}
    return { rss, pss }
  } catch {
    return null
  }
}

function run(host) {
  return new Promise((resolve) => {
    const out = `/tmp/tardis-editor-${host}-${process.pid}-${Date.now()}.png`
    const args = hosts[host].args.map((arg) => (arg === '' ? out : arg))
    const env = { ...hosts[host].env, BENCH_OUT: out }
    rmSync(out, { force: true })
    const started = performance.now()
    const child = spawn(hosts[host].command, args, { cwd: root, env, stdio: ['ignore', 'ignore', 'pipe'] })
    let peakRss = 0
    let peakPss = 0
    let stderr = ''
    child.stderr.on('data', (chunk) => { stderr += chunk })
    const sample = setInterval(() => {
      const processes = tree(child.pid)
      let rss = 0
      let pss = 0
      for (const pid of processes) {
        const value = memory(pid)
        if (!value) continue
        rss += value.rss
        pss += value.pss
      }
      peakRss = Math.max(peakRss, rss)
      peakPss = Math.max(peakPss, pss)
    }, 5)
    child.on('exit', (code) => {
      clearInterval(sample)
      const elapsed = performance.now() - started
      let bytes = 0
      try { bytes = statSync(out).size } catch {}
      rmSync(out, { force: true })
      resolve({
        host,
        code,
        ms: Number(elapsed.toFixed(1)),
        rss: Number((peakRss / 1024).toFixed(1)),
        pss: Number((peakPss / 1024).toFixed(1)),
        png: bytes,
        stderr: stderr.trim(),
      })
    })
  })
}

const samples = { tardis: [], electron: [] }
for (let index = 0; index < runs; index++) {
  for (const host of Object.keys(hosts)) samples[host].push(await run(host))
}
const median = (values) => {
  const sorted = [...values].sort((a, b) => a - b)
  return sorted[Math.floor(sorted.length / 2)]
}
const summary = {}
for (const [host, values] of Object.entries(samples)) {
  const ok = values.filter((value) => value.code === 0)
  summary[host] = {
    runs: values.length,
    ok: ok.length,
    ms: ok.length ? median(ok.map((value) => value.ms)) : null,
    rss: ok.length ? median(ok.map((value) => value.rss)) : null,
    pss: ok.length ? median(ok.map((value) => value.pss)) : null,
    png: ok.length ? median(ok.map((value) => value.png)) : null,
  }
}
rmSync(workspace, { recursive: true, force: true })
console.log(JSON.stringify({ runs, summary, samples }, null, 2))
if (Object.values(summary).some((value) => value.ok !== value.runs)) process.exit(1)
