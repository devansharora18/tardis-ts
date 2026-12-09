import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  createSignal,
  flushNow,
  jsx,
  render,
  type HostOp,
  type Patch,
  type RenderHandle,
} from '../../src/scene/index'

let patches: Patch[] = []
let handle: RenderHandle | null = null

beforeEach(() => {
  patches = []
  ;(globalThis as unknown as Record<string, unknown>)['__tardis_ts_flush'] = (
    json: string
  ): void => {
    patches.push(JSON.parse(json) as Patch)
  }
})

afterEach(() => {
  handle?.dispose()
  handle = null
  delete (globalThis as unknown as Record<string, unknown>)['__tardis_ts_flush']
})

function allOps(): HostOp[] {
  return patches.flatMap((patch) => patch.ops)
}

describe('rich text node', () => {
  it('emits the run list with the paragraph', () => {
    const runs = [
      { text: 'Revenue ', bold: true },
      { text: 'closed', italic: true, color: '#ff0000', size: 18 },
      { text: ' today.', underline: true },
    ]
    handle = render(() => jsx('richText', { runs, style: { width: 300 } }))
    flushNow()

    expect(
      allOps().some((op) => op.op === 'create' && op.kind === 'richText')
    ).toBe(true)
    expect(allOps().find((op) => op.op === 'runs')).toMatchObject({
      op: 'runs',
      runs,
    })
  })

  it('updates runs when the signal changes', () => {
    const [runs, setRuns] = createSignal([{ text: 'one' }])
    handle = render(() =>
      jsx('richText', { runs: () => runs(), style: { width: 300 } })
    )
    flushNow()
    setRuns([{ text: 'one ' }, { text: 'two', bold: true }])
    flushNow()

    const updates = allOps().filter((op) => op.op === 'runs')
    expect(updates).toHaveLength(2)
    expect(updates[1]).toMatchObject({
      op: 'runs',
      runs: [{ text: 'one ' }, { text: 'two', bold: true }],
    })
  })
})

import {
  applyMark,
  deleteRange,
  insertText,
  runsText,
  sliceRuns,
  styleAt,
  wordEnd,
  wordStart,
} from '../../src/scene/index'

describe('rich text run editing', () => {
  const runs = [
    { text: 'Revenue ', bold: true },
    { text: 'closed', italic: true, color: '#ff0000' },
    { text: ' today.' },
  ]

  it('slices across run boundaries without losing styles', () => {
    expect(sliceRuns(runs, 3, 13)).toEqual([
      { text: 'enue ', bold: true },
      { text: 'close', italic: true, color: '#ff0000' },
    ])
  })

  it('inserts text between runs', () => {
    const next = insertText(runs, 8, 8, 'XY', { underline: true })
    expect(runsText(next)).toBe('Revenue XYclosed today.')
    expect(next[1]).toMatchObject({ text: 'XY', underline: true })
  })

  it('deletes a range and merges adjacent runs', () => {
    expect(runsText(deleteRange(runs, 7, 14))).toBe('Revenue today.')
  })

  it('applies a mark only to the selected range', () => {
    const next = applyMark(runs, 8, 14, { bold: true })
    expect(next).toEqual([
      { text: 'Revenue ', bold: true },
      { text: 'closed', italic: true, color: '#ff0000', bold: true },
      { text: ' today.' },
    ])
  })

  it('reports the style at a caret boundary', () => {
    expect(styleAt(runs, 10)).toMatchObject({ italic: true })
    expect(styleAt(runs, 7)).toMatchObject({ bold: true })
    expect(styleAt(runs, 8)).toMatchObject({ bold: true })
    expect(styleAt(runs, 14)).toMatchObject({ italic: true })
  })

  it('finds word boundaries for navigation and double-click', () => {
    const text = 'one two three'
    expect(wordStart(text, 6)).toBe(4)
    expect(wordEnd(text, 6)).toBe(7)
    expect(wordStart(text, 0)).toBe(0)
    expect(wordEnd(text, text.length)).toBe(text.length)
  })
})
