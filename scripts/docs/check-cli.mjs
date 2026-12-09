// Diff the real CLI help against reference/cli.md.
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'

const root = path.resolve('.')
const cli = path.join(root, 'dist/bin/tardis-ts.js')
const doc = fs.readFileSync(path.join(root, 'site/docs/content/reference/cli.md'), 'utf8')
const commands = ['create', 'init', 'build', 'run', 'screenshot', 'dev', 'preview']
const failures = []

const documented = new Set([...doc.matchAll(/`(--[a-z-]+)`/g)].map((match) => match[1]))
for (const command of commands) {
  const help = execFileSync(process.execPath, [cli, command, '--help'], {
    encoding: 'utf8',
  })
  const flags = new Set(
    [...help.matchAll(/(?:^|\s)(--[a-z][a-z-]*)/g)]
      .map((match) => match[1])
      .filter((flag) => flag !== '--help')
  )
  for (const flag of flags) {
    if (!documented.has(flag)) failures.push(`${command}: undocumented ${flag}`)
  }
  if (!help.includes(command)) failures.push(`${command}: help does not name the command`)
}

for (const flag of documented) {
  if (!commands.some((command) => {
    const help = execFileSync(process.execPath, [cli, command, '--help'], { encoding: 'utf8' })
    return help.includes(flag)
  })) {
    failures.push(`cli.md documents a flag no command has: ${flag}`)
  }
}

if (failures.length > 0) {
  console.error(`docs cli failed:\n${failures.join('\n')}`)
  process.exit(1)
}
console.log(`docs cli: ${commands.length} commands, ${documented.size} flags`)
