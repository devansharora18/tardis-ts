// End-to-end acceptance for the M0 spike against the Chrome facts.
//
// Chrome is ground truth: scripts/e2e/css-fixtures.mjs writes
// /tmp/fixtures/report.json at 1280x800. The spike renders an equivalent page
// per fixture and prints its box tree; this script compares the two.
//
// Usage: node scripts/e2e/spike-fixtures.mjs [report.json]
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(fileURLToPath(new URL('../..', import.meta.url)))
const reportPath = process.argv[2] ?? '/tmp/fixtures/report.json'
const report = JSON.parse(readFileSync(reportPath, 'utf8'))

const PAGES = {
  'transform-translate': 'transform',
  'fixed-overlay': 'overlay',
  'grid-basic': 'grid',
  'grid-span': 'grid-span',
  'sticky-top': 'sticky',
  'sticky-in-transform': 'sticky-transform',
  'transform-nested': 'nested',
  'transform-rotate-hit': 'rotate',
}

const TOLERANCE = 0.5
let failures = 0

function run(page) {
  const output = execFileSync(
    'cargo',
    ['run', '-q', '--offline', '-p', 'dom-spike', '--', page],
    { cwd: path.join(root, 'native'), encoding: 'utf8' },
  )
  const lines = output.split('\n').filter((line) => line.startsWith('{'))
  const boxes = JSON.parse(lines[0]).boxes
  const extra = lines[1] ? JSON.parse(lines[1]) : {}
  return { boxes, extra }
}

function box(result, label) {
  const found = result.boxes.find((entry) => entry.label === label)
  if (!found) throw new Error(`no box labelled ${label}`)
  return found
}

function close(actual, expected) {
  return Math.abs(actual - expected) <= TOLERANCE
}

function expectRect(name, actual, expected) {
  const [x, y, w, h] = expected
  if (close(actual.x, x) && close(actual.y, y) && close(actual.w, w) && close(actual.h, h)) return
  failures += 1
  console.log(`  FAIL ${name}: got ${JSON.stringify(actual)} want ${expected}`)
}

function check(fixture, fn) {
  const page = PAGES[fixture]
  const facts = report[fixture]?.facts
  if (!page || !facts) {
    failures += 1
    console.log(`  FAIL ${fixture}: no page mapping or Chrome facts`)
    return
  }
  const before = failures
  try {
    fn(run(page), facts)
  } catch (error) {
    failures += 1
    console.log(`  FAIL ${fixture}: ${error.message}`)
  }
  if (failures === before) console.log(`  PASS ${fixture}`)
}

check('transform-translate', (result, facts) => {
  expectRect('.box', box(result, 'box'), [facts.box.x, facts.box.y, facts.box.width, facts.box.height])
  expectRect('.moved', box(result, 'moved'), [facts.moved.x, facts.moved.y, facts.moved.width, facts.moved.height])
})

check('fixed-overlay', (result, facts) => {
  const overlay = box(result, 'overlay')
  if (!close(1280 - (overlay.x + overlay.w), facts.overlay.right)) {
    failures += 1
    console.log(`  FAIL right inset: got ${1280 - (overlay.x + overlay.w)}`)
  }
  if (!close(800 - (overlay.y + overlay.h), facts.overlay.bottom)) {
    failures += 1
    console.log(`  FAIL bottom inset: got ${800 - (overlay.y + overlay.h)}`)
  }
})

check('grid-basic', (result, facts) => {
  const cells = result.boxes.filter((entry) => entry.label === 'cell12')
  if (cells.length !== facts.cells.length) {
    failures += 1
    console.log(`  FAIL cell count: got ${cells.length}`)
    return
  }
  cells.forEach((cell, index) => {
    const [x, y] = facts.cells[index]
    if (!close(cell.x, x) || !close(cell.y, y)) {
      failures += 1
      console.log(`  FAIL cell ${index}: got ${cell.x},${cell.y} want ${x},${y}`)
    }
  })
})

check('grid-span', (result, facts) => {
  expectRect('.wide', box(result, 'wide'), [facts.wide.x, facts.wide.y, facts.wide.width, facts.wide.height])
  const cells = result.boxes.filter((entry) => entry.label === 'cell')
  if (cells.length !== facts.cells.length) {
    failures += 1
    console.log(`  FAIL cell count: got ${cells.length}`)
    return
  }
  cells.forEach((cell, index) => {
    const [x, y] = facts.cells[index]
    if (!close(cell.x, x) || !close(cell.y, y)) {
      failures += 1
      console.log(`  FAIL cell ${index}: got ${cell.x},${cell.y} want ${x},${y}`)
    }
  })
})

check('sticky-top', (result, facts) => {
  const bar = box(result, 'bar')
  if (!close(bar.y, facts.barTop)) {
    failures += 1
    console.log(`  FAIL bar top: got ${bar.y} want ${facts.barTop}`)
  }
})

check('sticky-in-transform', (result, facts) => {
  const bar = box(result, 'bar')
  if (!close(bar.y, facts.barTop)) {
    failures += 1
    console.log(`  FAIL bar top: got ${bar.y} want ${facts.barTop}`)
  }
})

check('transform-nested', (result, facts) => {
  expectRect('.outer', box(result, 'outer'), [facts.outer.x, facts.outer.y, facts.outer.width, facts.outer.height])
  expectRect('.inner', box(result, 'inner'), [facts.inner.x, facts.inner.y, facts.inner.width, facts.inner.height])
})

check('transform-rotate-hit', (result, facts) => {
  if (result.extra.tileHit !== facts.tileHit) {
    failures += 1
    console.log(`  FAIL tileHit: got ${result.extra.tileHit} want ${facts.tileHit}`)
  }
})

console.log(failures === 0 ? 'all fixtures match Chrome' : `${failures} fixture checks failed`)
process.exit(failures === 0 ? 0 : 1)
