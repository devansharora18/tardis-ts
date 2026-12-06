// State and actions for the Starter example. No JSX here: every export is a
// signal or a function, so the behaviour can be tested without a host.
import { createSignal } from '@devansharora18/tardis-ts/scene'

export type Step = 1 | 2 | 3 | 4 | 5

const [count, setCount] = createSignal(0)
const [step, setStep] = createSignal<Step>(1)
const [history, setHistory] = createSignal<number[]>([])
const [status, setStatus] = createSignal('Ready')

export { count, setStatus, status, step, history }

export function increment(): void {
  update(count() + step(), 'Incremented')
}

export function decrement(): void {
  update(count() - step(), 'Decremented')
}

export function reset(): void {
  update(0, 'Reset to zero')
}

export function chooseStep(next: Step): void {
  setStep(next)
  setStatus(`Step is ${next}`)
}

function update(next: number, message: string): void {
  setCount(next)
  setHistory([next, ...history()].slice(0, 6))
  setStatus(message)
}
