import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { execFileSync, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { bundleApp } from '../../src/compiler/bundle'

const root = path.resolve(__dirname, '../..')
const nativeDir = path.join(root, 'native')
const headlessTarget = path.join(nativeDir, 'target', 'headless')
const bin = path.join(
  headlessTarget,
  'debug',
  process.platform === 'win32' ? 'tardis-ts-native.exe' : 'tardis-ts-native'
)
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'tardis-e2e-'))

interface Dump {
  width: number
  height: number
  nodes: Array<{
    id: number
    kind: string
    x: number
    y: number
    width: number
    height: number
    text: string | null
    children: number[]
  }>
}

beforeAll(() => {
  execFileSync('cargo', ['build', '--no-default-features'], {
    cwd: nativeDir,
    stdio: 'pipe',
    env: { ...process.env, CARGO_TARGET_DIR: headlessTarget },
  })
})

afterAll(() => {
  fs.rmSync(temp, { recursive: true, force: true })
})

function run(args: string[]): { status: number; stderr: string } {
  const result = spawnSync(bin, args, { encoding: 'utf8' })
  return {
    status: result.status ?? 1,
    stderr: `${result.stderr ?? ''}${result.stdout ?? ''}`,
  }
}

function readDump(file: string): Dump {
  return JSON.parse(fs.readFileSync(file, 'utf8')) as Dump
}

describe('native end to end', () => {
  it('compiles tsx, runs quickjs, lays out, clicks, and re-renders', async () => {
    const bundle = path.join(temp, 'app.js')
    const built = await bundleApp({
      entry: path.join(root, 'examples-extra/native-counter/app.tsx'),
      outfile: bundle,
      minify: false,
    })
    expect(built.bytes).toBeGreaterThan(1000)

    const initialPng = path.join(temp, 'initial.png')
    const initialDump = path.join(temp, 'initial.json')
    const first = run([
      '--headless',
      '--bundle',
      bundle,
      '--width',
      '800',
      '--height',
      '600',
      '--out',
      initialPng,
      '--dump',
      initialDump,
    ])
    expect(first.status, first.stderr).toBe(0)
    expect(fs.existsSync(initialPng)).toBe(true)
    expect(fs.statSync(initialPng).size).toBeGreaterThan(1000)

    const dump = readDump(initialDump)
    const countNode = dump.nodes.find((node) => node.text === 'count = 0')
    expect(countNode).toBeDefined()
    const buttonText = dump.nodes.find((node) => node.text === 'increment')
    expect(buttonText).toBeDefined()
    const button = dump.nodes.find((node) => node.children.includes(buttonText!.id))
    expect(button).toBeDefined()
    expect(button!.width).toBeGreaterThan(50)

    const x = button!.x + button!.width / 2
    const y = button!.y + button!.height / 2
    const clickedPng = path.join(temp, 'clicked.png')
    const clickedDump = path.join(temp, 'clicked.json')
    const second = run([
      '--headless',
      '--bundle',
      bundle,
      '--width',
      '800',
      '--height',
      '600',
      '--out',
      clickedPng,
      '--dump',
      clickedDump,
      '--click',
      `${x},${y}`,
    ])
    expect(second.status, second.stderr).toBe(0)

    const after = readDump(clickedDump)
    expect(after.nodes.some((node) => node.text === 'count = 1')).toBe(true)
    expect(fs.existsSync(clickedPng)).toBe(true)
    expect(fs.statSync(clickedPng).size).toBeGreaterThan(1000)
  }, 300_000)

  it('clicks a filter inside a dynamic list and re-renders', async () => {
    const bundle = path.join(temp, 'todo.js')
    await bundleApp({
      entry: path.join(root, 'examples/react-todo/app.tsx'),
      outfile: bundle,
      minify: false,
    })

    const initialDump = path.join(temp, 'todo-initial.json')
    const first = run([
      '--headless',
      '--bundle',
      bundle,
      '--width',
      '800',
      '--height',
      '600',
      '--out',
      path.join(temp, 'todo-initial.png'),
      '--dump',
      initialDump,
    ])
    expect(first.status, first.stderr).toBe(0)
    const dump = readDump(initialDump)
    const label = dump.nodes.find(
      (node) =>
        node.text === 'open' &&
        dump.nodes.some(
          (parent) => parent.children.includes(node.id) && parent.width > 100
        )
    )
    expect(label).toBeDefined()
    const row = dump.nodes.find((node) => node.children.includes(label!.id))
    expect(row).toBeDefined()

    const clickedDump = path.join(temp, 'todo-clicked.json')
    const second = run([
      '--headless',
      '--bundle',
      bundle,
      '--width',
      '800',
      '--height',
      '600',
      '--out',
      path.join(temp, 'todo-clicked.png'),
      '--dump',
      clickedDump,
      '--click',
      `${row!.x + row!.width / 2},${row!.y + row!.height / 2}`,
    ])
    expect(second.status, second.stderr).toBe(0)
    const after = readDump(clickedDump)
    const texts = after.nodes
      .map((node) => node.text)
      .filter((text): text is string => Boolean(text))
    expect(texts).toContain('2 shown')
    expect(texts).toContain('2 of 3 tasks')
  }, 300_000)

  it('clicks the paint canvas and stamps a stroke', async () => {
    const bundle = path.join(temp, 'paint.js')
    await bundleApp({
      entry: path.join(root, 'examples/paint/app.tsx'),
      outfile: bundle,
      minify: false,
    })

    const initialDump = path.join(temp, 'paint-initial.json')
    const first = run([
      '--headless',
      '--bundle',
      bundle,
      '--width',
      '800',
      '--height',
      '600',
      '--out',
      path.join(temp, 'paint-initial.png'),
      '--dump',
      initialDump,
    ])
    expect(first.status, first.stderr).toBe(0)
    const dump = readDump(initialDump)
    const canvas = dump.nodes.find((node) => node.kind === 'image')
    expect(canvas).toBeDefined()
    expect(canvas!.width).toBe(534)
    expect(canvas!.height).toBe(300)
    expect(canvas!.y).toBeGreaterThan(100)
    const texts = dump.nodes
      .map((node) => node.text)
      .filter((text): text is string => Boolean(text))
    expect(texts).toContain('Ready')
    expect(texts).toContain('0 undo · 0 redo')

    const clickedDump = path.join(temp, 'paint-clicked.json')
    const second = run([
      '--headless',
      '--bundle',
      bundle,
      '--width',
      '800',
      '--height',
      '600',
      '--out',
      path.join(temp, 'paint-clicked.png'),
      '--dump',
      clickedDump,
      '--click',
      `${canvas!.x + canvas!.width / 2},${canvas!.y + canvas!.height / 2}`,
    ])
    expect(second.status, second.stderr).toBe(0)
    const after = readDump(clickedDump)
    const afterTexts = after.nodes
      .map((node) => node.text)
      .filter((text): text is string => Boolean(text))
    expect(afterTexts).toContain('Stroke saved')
    expect(afterTexts).toContain('1 undo · 0 redo')
  }, 300_000)

  it('mounts only a window of a 10k virtual list and scrolls', async () => {
    const bundle = path.join(temp, 'virtual.js')
    await bundleApp({
      entry: path.join(root, 'examples-extra/virtual-10k/app.tsx'),
      outfile: bundle,
    })

    const initialDump = path.join(temp, 'virtual-initial.json')
    const first = run([
      '--headless',
      '--bundle',
      bundle,
      '--width',
      '800',
      '--height',
      '600',
      '--out',
      path.join(temp, 'virtual-initial.png'),
      '--dump',
      initialDump,
    ])
    expect(first.status, first.stderr).toBe(0)
    const initial = readDump(initialDump)
    expect(initial.nodes.length).toBeLessThan(600)
    const initialTexts = initial.nodes
      .map((node) => node.text)
      .filter((text): text is string => Boolean(text))
    expect(initialTexts).toContain('Ada Lovelace')
    expect(initialTexts).toContain('katherine.hopper4@example.com')

    const scrolledDump = path.join(temp, 'virtual-scrolled.json')
    const second = run([
      '--headless',
      '--bundle',
      bundle,
      '--width',
      '800',
      '--height',
      '600',
      '--out',
      path.join(temp, 'virtual-scrolled.png'),
      '--dump',
      scrolledDump,
      '--wheel',
      '400,300,400',
    ])
    expect(second.status, second.stderr).toBe(0)
    const scrolled = readDump(scrolledDump)
    expect(scrolled.nodes.length).toBeLessThan(600)
    const scrolledTexts = scrolled.nodes
      .map((node) => node.text)
      .filter((text): text is string => Boolean(text))
    expect(scrolledTexts).not.toContain('katherine.hopper4@example.com')
    expect(scrolledTexts).toContain('ada.lovelace11@example.com')
  }, 300_000)

  it('renders accessible form fields and a checkbox natively', async () => {
    const bundle = path.join(temp, 'forms.js')
    await bundleApp({
      entry: path.join(root, 'examples-extra/forms/app.tsx'),
      outfile: bundle,
    })
    const dumpPath = path.join(temp, 'forms.json')
    const result = run([
      '--headless',
      '--bundle',
      bundle,
      '--width',
      '800',
      '--height',
      '600',
      '--out',
      path.join(temp, 'forms.png'),
      '--dump',
      dumpPath,
    ])
    expect(result.status, result.stderr).toBe(0)
    const dump = readDump(dumpPath)
    const texts = dump.nodes
      .map((node) => node.text)
      .filter((text): text is string => Boolean(text))
    expect(texts).toContain('Create your workspace')
    expect(texts).toContain('Full name')
    expect(texts).toContain('Work email')
    expect(texts).toContain('Company')
    expect(texts).toContain('Create workspace')
  }, 300_000)
})
