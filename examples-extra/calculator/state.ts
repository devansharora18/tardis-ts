// Calculator state and actions. No JSX: everything here is a signal or a
// function, so the keypad behaviour can be exercised without a host.
import { createSignal, writeClipboard, type SceneEvent } from '@devansharora18/tardis-ts/scene'
import { accents, type Accent } from '../../examples/shared/office'
import { calculate } from './calc'

export interface Entry {
  id: string
  expression: string
  result: string
}

export const ACCENT: Accent = accents.outlook
const STORAGE_KEY = 'tardis-ts.calculator.history.v2'

export const [expression, setExpression] = createSignal('')
export const [result, setResult] = createSignal('0')
export const [history, setHistory] = createSignal<Entry[]>(loadHistory())
export const [memory, setMemory] = createSignal<number | null>(null)
export const [showHistory, setShowHistory] = createSignal(true)
export const [status, setStatus] = createSignal('Ready')

function loadHistory(): Entry[] {
  if (typeof localStorage === 'undefined') return []
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (!stored) return []
    const parsed = JSON.parse(stored) as Entry[]
    return Array.isArray(parsed) ? parsed.slice(0, 30) : []
  } catch {
    return []
  }
}

export function saveHistory(next: Entry[]): void {
  setHistory(next)
  try {
    localStorage?.setItem(STORAGE_KEY, JSON.stringify(next))
  } catch {
    // memory only
  }
}

export function press(key: string): void {
  if (key === 'C') {
    setExpression('')
    setResult('0')
    setStatus('Cleared')
    return
  }
  if (key === '⌫') {
    setExpression((value) => value.slice(0, -1))
    return
  }
  if (key === '±') {
    const current = expression()
    setExpression(
      current === ''
        ? result().startsWith('-')
          ? result().slice(1)
          : `-${result()}`
        : current.startsWith('-')
          ? current.slice(1)
          : `-${current}`
    )
    return
  }
  if (key === '=') {
    const source = expression()
    const value = calculate(source)
    setResult(value)
    if (value === 'Error') {
      setStatus(source === '' ? 'Nothing to evaluate' : 'Invalid expression')
      return
    }
    saveHistory(
      [{ id: `calc-${Date.now()}`, expression: source, result: value }, ...history()].slice(0, 30)
    )
    setExpression(value)
    setStatus(`${source} = ${value}`)
    return
  }
  setExpression((value) => value + key)
}

function routeKey(key: string): void {
  if (/^[0-9.+\-*/()%]$/.test(key)) press(key)
  else if (key === 'Backspace') press('⌫')
  else if (key === 'Escape') press('C')
  else if (key === 'x' || key === 'X') press('*')
}

/**
 * Enter always evaluates, whatever control has focus; Space activates the
 * focused control. Without a handler on the control itself the framework also
 * activates it on Enter, which turned `7`, `+2`, Enter into `7+27`.
 */
export function controlKey(action?: () => void) {
  return (event: SceneEvent) => {
    const key = event.key ?? ''
    if (key === 'Enter') {
      event.preventDefault?.()
      press('=')
      return
    }
    if (key === ' ') {
      if (!action) return
      event.preventDefault?.()
      action()
      return
    }
    routeKey(key)
  }
}

export function memoryAction(label: string): void {
  if (label === 'MC') {
    setMemory(null)
    setStatus('Memory cleared')
    return
  }
  if (label === 'MR') {
    recallMemory()
    return
  }
  const value = Number(result())
  if (!Number.isFinite(value)) {
    setStatus('Result is not a number')
    return
  }
  if (label === 'MS') {
    setMemory(value)
    setStatus('Stored in memory')
  } else if (label === 'M+') {
    setMemory((current) => (current ?? 0) + value)
    setStatus('Added to memory')
  } else if (label === 'M−') {
    setMemory((current) => (current ?? 0) - value)
    setStatus('Subtracted from memory')
  }
}

export function recall(entry: Entry): void {
  setExpression(entry.result)
  setResult(entry.result)
  setStatus('History recalled')
}

export function clearHistory(): void {
  saveHistory([])
  setStatus('History cleared')
}

function recallMemory(): void {
  if (memory() === null) {
    setStatus('Memory is empty')
    return
  }
  setExpression(String(memory()))
  setStatus('Memory recalled')
}

export function copyResult(): void {
  writeClipboard(result())
  setStatus('Result copied')
}

/** The keycap glyphs map onto the characters the parser understands. */
export function mapped(key: string): string {
  if (key === '÷') return '/'
  if (key === '×') return '*'
  if (key === '−') return '-'
  return key
}

