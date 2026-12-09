import { afterEach, describe, expect, it } from 'vitest'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { JSDOM } from 'jsdom'
import { createProject } from '../../src/cli/commands/init'
import { bundleApp } from '../../src/compiler/bundle'

const dirs: string[] = []

function temp(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tardis-scaffold-'))
  dirs.push(dir)
  return dir
}

afterEach(() => {
  for (const dir of dirs.splice(0)) {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})

describe('scaffolder', () => {
  it('writes a web + tailwind + sheet project', async () => {
    const dir = temp()
    const result = await createProject(path.join(dir, 'sheet-app'), {
      platform: 'web',
      styling: 'tailwind',
      template: 'sheet',
      install: false,
      git: false,
      prompt: false,
    })
    expect(result.files).toContain('app.tsx')
    expect(result.files).toContain('pages/sheet/main.tsx')
    expect(result.files).toContain('lib/sheet.ts')
    expect(result.files).toContain('AGENTS.md')
    expect(result.files).toContain('CLAUDE.md')
    expect(result.files).toContain('tailwind.config.js')
    expect(result.files).toContain('src/styles.css')
    const pkg = JSON.parse(
      fs.readFileSync(path.join(dir, 'sheet-app', 'package.json'), 'utf8')
    )
    expect(pkg.scripts['dev']).toContain('tardis-ts dev --target web')
    expect(pkg.scripts['build:web']).toContain('--css')
    expect(pkg.devDependencies.tailwindcss).toBeTruthy()
    expect(pkg.scripts['screenshot']).toBeUndefined()

    const app = fs.readFileSync(path.join(dir, 'sheet-app', 'app.tsx'), 'utf8')
    expect(app).toContain("from './pages/sheet/main'")
    const page = fs.readFileSync(
      path.join(dir, 'sheet-app', 'pages/sheet/main.tsx'),
      'utf8'
    )
    expect(page).toContain('VirtualList')
    expect(page).toContain('className')
    expect(
      fs.readFileSync(path.join(dir, 'sheet-app', 'CLAUDE.md'), 'utf8').trim()
    ).toBe('Read AGENTS.md.')
    const sheet = fs.readFileSync(path.join(dir, 'sheet-app', 'lib/sheet.ts'), 'utf8')
    expect(sheet).toContain('100_000')

    const bundle = await bundleApp({
      entry: path.join(dir, 'sheet-app', 'app.tsx'),
      outfile: path.join(dir, 'sheet-app', 'dist/web/app.js'),
      target: 'web',
    })
    expect(bundle.bytes).toBeGreaterThan(1000)
  }, 120_000)

  it('writes a React-style counter app with the example layout', async () => {
    const dir = temp()
    const result = await createProject(path.join(dir, 'counter-app'), {
      platform: 'both',
      template: 'counter',
      install: false,
      git: false,
      prompt: false,
    })
    expect(result.files).toEqual(
      expect.arrayContaining([
        'app.tsx',
        'pages/home/main.tsx',
        'components/Counter.tsx',
      ])
    )
    expect(result.files).not.toContain('state.ts')

    const app = fs.readFileSync(path.join(dir, 'counter-app', 'app.tsx'), 'utf8')
    expect(app).toContain("from './pages/home/main'")
    expect(app).not.toContain('jsx(')
    const page = fs.readFileSync(
      path.join(dir, 'counter-app', 'pages/home/main.tsx'),
      'utf8'
    )
    expect(page).toContain('<Counter />')
    const counter = fs.readFileSync(
      path.join(dir, 'counter-app', 'components/Counter.tsx'),
      'utf8'
    )
    expect(counter).toContain('useState(0)')
    expect(counter).toContain('{count}')
    expect(counter).not.toContain('jsx(')
    expect(counter).not.toContain('dynamic(')

    const bundle = await bundleApp({
      entry: path.join(dir, 'counter-app', 'app.tsx'),
      outfile: path.join(dir, 'counter-app', 'dist/web/app.js'),
      target: 'web',
    })
    expect(bundle.bytes).toBeGreaterThan(1000)
    expect(fs.existsSync(bundle.shell!)).toBe(true)

    const dom = new JSDOM(fs.readFileSync(bundle.shell!, 'utf8'), {
      runScripts: 'outside-only',
      url: 'http://localhost/',
    })
    dom.window.eval(fs.readFileSync(bundle.outfile, 'utf8'))
    const mounted = dom.window.document.getElementById('app')!
    expect(mounted.textContent).toContain('Hello, Tardis')
    expect(mounted.textContent).toContain('Count: 0')
    const button = Array.from(
      mounted.querySelectorAll<HTMLElement>('[data-tardis-ts]')
    ).find((element) => element.textContent === 'Increment')
    expect(button).toBeTruthy()
    button!.dispatchEvent(
      new dom.window.MouseEvent('pointerdown', { bubbles: true })
    )
    button!.dispatchEvent(new dom.window.MouseEvent('pointerup', { bubbles: true }))
    expect(mounted.textContent).toContain('Count: 1')
  }, 120_000)

  it('splits the form template into page, component, and validation', async () => {
    const dir = temp()
    const result = await createProject(path.join(dir, 'form-app'), {
      platform: 'both',
      template: 'form',
      install: false,
      git: false,
      prompt: false,
    })
    expect(result.files).toEqual(
      expect.arrayContaining([
        'app.tsx',
        'pages/signup/main.tsx',
        'components/SignupForm.tsx',
        'lib/validation.ts',
      ])
    )
    const form = fs.readFileSync(
      path.join(dir, 'form-app', 'components/SignupForm.tsx'),
      'utf8'
    )
    expect(form).toContain('useState(false)')
    expect(form).not.toContain('createSignal')
    expect(form).not.toContain('jsx(')

    const bundle = await bundleApp({
      entry: path.join(dir, 'form-app', 'app.tsx'),
      outfile: path.join(dir, 'form-app', 'dist/web/app.js'),
      target: 'web',
    })
    expect(bundle.bytes).toBeGreaterThan(1000)
  }, 120_000)

  it('writes a native-only project without web scripts', async () => {
    const dir = temp()
    await createProject(path.join(dir, 'native-app'), {
      platform: 'native',
      styling: 'tailwind',
      template: 'counter',
      install: false,
      git: false,
      prompt: false,
    })
    const pkg = JSON.parse(
      fs.readFileSync(path.join(dir, 'native-app', 'package.json'), 'utf8')
    )
    expect(pkg.scripts['dev']).toBe('tardis-ts dev')
    expect(pkg.scripts['screenshot']).toBe('tardis-ts screenshot')
    expect(pkg.scripts['dev:web']).toBeUndefined()
    expect(pkg.devDependencies).toBeUndefined()
    expect(resultTailwindFile(dir)).toBe(false)
  })

  it('refuses a non-empty directory unless forced', async () => {
    const dir = temp()
    fs.writeFileSync(path.join(dir, 'keep.txt'), 'x')
    await expect(
      createProject(dir, { install: false, git: false, prompt: false })
    ).rejects.toThrow(/not empty/)
    const result = await createProject(dir, {
      install: false,
      git: false,
      prompt: false,
      force: true,
    })
    expect(result.files).toContain('app.tsx')
    expect(fs.existsSync(path.join(dir, 'keep.txt'))).toBe(true)
  })
})

function resultTailwindFile(dir: string): boolean {
  return fs.existsSync(path.join(dir, 'native-app', 'tailwind.config.js'))
}
