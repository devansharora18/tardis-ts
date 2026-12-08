import { ROWS, ROW_HEIGHT } from './model'
import { setScrollTop } from './store'

async function runSheetBench(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 400))
  const samples: number[] = []
  const max = ROWS * ROW_HEIGHT - 560
  let last = performance.now()
  for (let frame = 0; frame < 120; frame += 1) {
    setScrollTop((frame * ROW_HEIGHT * 8) % max)
    await new Promise<number>((resolve) => requestAnimationFrame(resolve))
    const now = performance.now()
    samples.push(now - last)
    last = now
  }
  const sorted = [...samples].sort((a, b) => a - b)
  const mean = sorted.reduce((sum, value) => sum + value, 0) / sorted.length
  window.__benchResult = {
    frames: sorted.length,
    mean,
    p50: sorted[Math.floor(sorted.length / 2)]!,
    p95: sorted[Math.min(Math.floor(sorted.length * 0.95), sorted.length - 1)]!,
    dropped: sorted.filter((value) => value > 16.7).length,
    fps: 1000 / mean,
  }
}

export function startSheetBench(): void {
  if (
    typeof window !== 'undefined' &&
    window.location.search.includes('sheetBench=1')
  ) {
    void runSheetBench()
  }
}

declare global {
  interface Window {
    __benchResult?: Record<string, number>
  }
}
