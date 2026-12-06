// Editor-specific typing latency. The generic typing app is measured on both
// hosts; this runs the real editor and samples the text area, because the
// editor's status counter is not yet a stable external signal.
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

const samples = []
for (let round = 1; round <= rounds; round++) {
  const workspace = mkdtempSync(path.join(tmpdir(), 'tardis-editor-bench-'))
  cpSync(path.join(root, 'examples/editor/workspace'), workspace, { recursive: true })
  const child = spawn(process.execPath, ['bin/tardis.mjs', 'examples/editor/app.tsx', '--dev', '--watch-ignore', 'examples/editor/workspace'], {
    cwd: root,
    env: {
      ...process.env,
      WINIT_UNIX_BACKEND: 'x11',
      TARDIS_EDITOR_EDIT: '1',
      TARDIS_EDITOR_ROOT: workspace,
    },
    stdio: ['ignore', 'ignore', 'pipe'],
    detached: true,
  })
  let stderr = ''
  child.stderr.on('data', (chunk) => { stderr += chunk })
  await sleep(3200)
  const result = spawnSync('python3', [
    path.join(root, 'scripts/x11-typing.py'),
    '--title', 'Tardis',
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
    console.error(`round ${round} failed: ${result.stderr || result.stdout}`)
    if (stderr.trim()) console.error(stderr.trim().split('\n').slice(-3).join('\n'))
    setTimeout(() => {}, 0)
    continue
  }
  const parsed = JSON.parse(result.stdout)
  samples.push(parsed)
  console.error(`round ${round}: median ${parsed.median_ms} ms (${parsed.samples}/${keys})`)
}

const all = samples.flatMap((sample) => sample.latencies_ms).sort((a, b) => a - b)
const summary = {
  host: 'tardis-editor',
  rounds: samples.length,
  samples: all.length,
  median_ms: all.length ? Number(all[Math.floor(all.length / 2)].toFixed(2)) : null,
  p95_ms: all.length ? Number(all[Math.min(all.length - 1, Math.floor(all.length * 0.95))].toFixed(2)) : null,
  per_round: samples,
}
console.log(JSON.stringify(summary, null, 2))
