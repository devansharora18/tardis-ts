import { describe, expect, it } from 'vitest'
import {
  createRoot,
  flushNow,
  useEffect,
  useMemo,
  useRef,
  useState,
} from '../../src/scene/index'

describe('react-style hooks', () => {
  it('returns a callable state getter that coerces to its value', () => {
    const [count, setCount] = useState(0)
    expect(count()).toBe(0)
    expect(count.get()).toBe(0)
    expect(count + 1).toBe(1)
    expect(`${count}`).toBe('0')

    setCount(2)
    expect(count()).toBe(2)
    setCount((value) => value + 3)
    expect(count()).toBe(5)
  })

  it('memoizes derived state and updates when its source changes', () => {
    const [count, setCount] = useState(2)
    const double = useMemo(() => count() * 2)
    expect(double()).toBe(4)
    setCount(4)
    expect(double()).toBe(8)
  })

  it('runs an effect on dependency changes and cleans it up', () => {
    let runs = 0
    let cleanups = 0
    const dispose = createRoot((stop) => {
      const [count, setCount] = useState(0)
      useEffect(() => {
        runs += 1
        const value = count()
        return () => {
          cleanups += 1
          void value
        }
      }, [count])
      ;(globalThis as unknown as { bump: (n: number) => void }).bump = setCount
      return stop
    })
    flushNow()
    expect(runs).toBe(1)
    ;(globalThis as unknown as { bump: (n: number) => void }).bump(1)
    flushNow()
    expect(runs).toBe(2)
    expect(cleanups).toBe(1)
    dispose()
    expect(cleanups).toBe(2)
  })

  it('keeps a mutable ref without tracking it', () => {
    const ref = useRef({ hits: 0 })
    ref.current.hits += 1
    expect(ref.current.hits).toBe(1)
  })
})
