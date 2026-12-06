// Compare editor-specific typing latency on the same React UI under Tardis and
// Electron. Keys are injected by the external X11 harness; the sampled region is
// the code textarea around the caret.
import { spawn, spawnSync } from 'node:child_process'
import { cpSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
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

const electronEnv = {
  ...process.env,
  XDG_SESSION_TYPE: 'x11',
  XDG_SESSION_DESKTOP: 'x11',
  DESKTOP_SESSION: 'x11',
  ELECTRON_OZONE_PLATFORM_HINT: 'x11',
  TARDIS_EDITOR_EDIT: '1',
}
delete electronEnv.WAYLAND_DISPLAY
delete electronEnv.WAYLAND_SOCKET
delete electronEnv.XAUTHORITY

const hosts = {
  tardis: {
    command: path.join(root, 'examples/editor/pack/tardis'),
    args: [],
    title: 'Tardis',
    wait: 2800,
  },
  electron: {
    command: path.join(root, 'node_modules/electron/dist/electron'),
    args: ['examples/editor/electron/main.mjs'],
    title: 'Tardis Code',
    wait: 3500,
  },
}

function stop(child) {
  try {
    process.kill(-child.pid, 'SIGKILL')
  } catch {
    try { child.kill('SIGKILL') } catch {}
  }
}

async function runRound(host) {
  const workspace = mkdtempSync(path.join(tmpdir(), 'tardis-editor-typing-'))
  cpSync(path.join(root, 'examples/editor/workspace'), workspace, { recursive: true })
  const env = {
    ...process.env,
    ...(host === 'electron' ? electronEnv : { WINIT_UNIX_BACKEND: 'x11' }),
    TARDIS_EDITOR_ROOT: workspace,
    TARDIS_EDITOR_EDIT: '1',
  }
  const child = spawn(hosts[host].command, hosts[host].args, {
    cwd: root,
    env,
    stdio: ['ignore', 'ignore', 'pipe'],
    detached: true,
  })
  let stderr = ''
  child.stderr.on('data', (chunk) => { stderr += chunk })
  await sleep(hosts[host].wait)
  const result = spawnSync('python3', [
    path.join(root, 'scripts/x11-typing.py'),
    '--title', hosts[host].title,
    '--click-x', '600',
    '--click-y', '300',
    '--sample-x', '560',
    '--sample-y', '280',
    '--sample-w', '300',
    '--sample-h', '26',
    '--min-diff', '50',
    '--keys', String(keys),
  ], { cwd: root, env: { ...process.env, DISPLAY: display }, encoding: 'utf8', timeout: 60000 })
  stop(child)
  await sleep(700)
  rmSync(workspace, { recursive: true, force: true })
  if (result.status !== 0) {
    console.error(`${host}: ${result.stderr || result.stdout}`)
    if (stderr.trim()) console.error(stderr.trim().split('\n').slice(-3).join('\n'))
    return null
  }
  const parsed = JSON.parse(result.stdout)
  console.error(`${host}: ${parsed.samples}/${keys} samples, median ${parsed.median_ms} ms`)
  return parsed
}

const samples = {}
for (const host of Object.keys(hosts)) {
  samples[host] = []
  for (let round = 1; round <= rounds; round++) {
    const result = await runRound(host)
    if (result) samples[host].push(result)
  }
}
const median = (values) => {
  const sorted = [...values].sort((a, b) => a - b)
  return sorted[Math.floor(sorted.length / 2)]
}
const summary = {}
for (const [host, values] of Object.entries(samples)) {
  const all = values.flatMap((value) => value.latencies_ms).sort((a, b) => a - b)
  summary[host] = {
    rounds: values.length,
    samples: all.length,
    median_ms: all.length ? Number(median(all).toFixed(2)) : null,
    p95_ms: all.length ? Number(all[Math.min(all.length - 1, Math.floor(all.length * 0.95))].toFixed(2)) : null,
    per_round: values.map((value) => ({ median_ms: value.median_ms, samples: value.samples })),
  }
}
console.log(JSON.stringify(summary, null, 2))
