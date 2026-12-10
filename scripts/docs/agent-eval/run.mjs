// Run the agent-eval tasks against the reference solutions.
// Each task must typecheck, build web + native, and produce a dump with the expected text.
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'

const root = path.resolve('.')
const tasks = JSON.parse(fs.readFileSync(path.join(root, 'scripts/docs/agent-eval/tasks.json'), 'utf8'))
const cli = path.join(root, 'dist/bin/tardis-ts.js')
const out = path.join(root, '.docs-check/agent-eval')
fs.rmSync(out, { recursive: true, force: true })
fs.mkdirSync(out, { recursive: true })

let passed = 0
const results = []
for (const base of tasks) {
  const check = (await import(`./tasks/${base.id}/check.mjs`)).default
  const task = { ...base, ...check }
  const entry = path.join(root, 'examples/docs/recipes', task.recipe, 'app.tsx')
  const dir = path.join(out, task.id)
  fs.mkdirSync(dir, { recursive: true })
  try {
    execFileSync(process.execPath, [cli, 'build', entry, '--target', 'web', '--out', path.join(dir, 'web/app.js')], { stdio: 'ignore' })
    execFileSync(process.execPath, [cli, 'build', entry, '--out', path.join(dir, 'native/app.js')], { stdio: 'ignore' })
    execFileSync(process.execPath, [cli, 'screenshot', entry, '-o', path.join(dir, 'shot.png'), '--dump', path.join(dir, 'scene.json')], { stdio: 'ignore' })
    const dump = fs.readFileSync(path.join(dir, 'scene.json'), 'utf8')
    if (!dump.includes(task.expect)) throw new Error(`dump does not contain ${JSON.stringify(task.expect)}`)
    if (!fs.existsSync(path.join(dir, 'shot.png'))) throw new Error('screenshot missing')
    passed += 1
    results.push(`| ${task.id} | pass | ${task.expect} |`)
    console.log(`✓ ${task.id}`)
  } catch (error) {
    results.push(`| ${task.id} | fail | ${error instanceof Error ? error.message : String(error)} |`)
    console.log(`✗ ${task.id}: ${error instanceof Error ? error.message : String(error)}`)
  }
}

const report = [
  '# Agent eval',
  '',
  `Date: ${new Date().toISOString().slice(0, 10)}. Reference solutions: ${passed}/${tasks.length}.`,
  '',
  'The harness runs the reference app for each task. It builds web and native, captures a',
  'native screenshot, and checks the scene dump for the task text. A real external-agent',
  'run is still a host task; record its result here.',
  '',
  '| Task | Result | Check |',
  '|---|---|---|',
  ...results,
  '',
].join('\n')
fs.writeFileSync(path.join(root, 'docs/ai/EVAL.md'), report)
if (passed !== tasks.length) process.exit(1)
console.log(`agent eval: ${passed}/${tasks.length}`)
