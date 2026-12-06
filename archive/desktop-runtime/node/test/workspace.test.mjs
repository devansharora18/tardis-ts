import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { test } from 'node:test'
import path from 'node:path'
import { createDir, createFile, deletePath, listWorkspace, readText, renamePath, writeText } from '../../examples/editor/workspace.mjs'
import { metaFor } from '../../examples/editor/meta.mjs'

test('the editor workspace reads, lists and saves text files', () => {
  const root = mkdtempSync(path.join(tmpdir(), 'tardis-workspace-'))
  mkdirSync(path.join(root, 'src'))
  mkdirSync(path.join(root, 'node_modules'))
  writeFileSync(path.join(root, 'src/app.tsx'), 'export const a = 1\n')
  writeFileSync(path.join(root, 'README.md'), '# hello\n')
  writeFileSync(path.join(root, 'skip.bin'), 'binary')
  writeFileSync(path.join(root, 'node_modules/ignored.js'), 'nope')

  const tree = listWorkspace(root)
  assert.ok(tree.some((entry) => entry.dir && entry.path === 'src'))
  assert.ok(tree.some((entry) => entry.path === 'src/app.tsx' && entry.depth === 1))
  assert.ok(tree.some((entry) => entry.path === 'README.md'))
  assert.ok(!tree.some((entry) => entry.path === 'skip.bin'))
  assert.ok(!tree.some((entry) => entry.path.startsWith('node_modules')))

  assert.equal(readText(root, 'src/app.tsx'), 'export const a = 1\n')
  writeText(root, 'src/extra/file.ts', 'export const b = 2\n')
  assert.equal(readText(root, 'src/extra/file.ts'), 'export const b = 2\n')
  assert.equal(metaFor('window.rs').language, 'Rust')
  assert.equal(metaFor('README.md').language, 'Markdown')
  assert.throws(() => readText(root, '../outside.txt'))

  createDir(root, 'empty')
  assert.ok(listWorkspace(root).some((entry) => entry.dir && entry.path === 'empty'))
  createFile(root, 'src/new.ts', 'export const c = 3\n')
  assert.equal(readText(root, 'src/new.ts'), 'export const c = 3\n')
  assert.throws(() => createFile(root, 'src/new.ts'))
  assert.throws(() => createFile(root, 'notes.bin'))
  renamePath(root, 'src/new.ts', 'src/renamed.ts')
  assert.throws(() => readText(root, 'src/new.ts'))
  assert.equal(readText(root, 'src/renamed.ts'), 'export const c = 3\n')
  assert.throws(() => renamePath(root, 'src/renamed.ts', 'src/app.tsx'))
  deletePath(root, 'src/renamed.ts')
  assert.throws(() => readText(root, 'src/renamed.ts'))
  assert.throws(() => deletePath(root, ''))
  rmSync(root, { recursive: true, force: true })
})
