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
