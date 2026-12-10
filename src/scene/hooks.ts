// React-style hooks for the fine-grained scene runtime.
//
// Components run once: state is a signal, not a re-render. The getter returned
// by useState is callable, coercible (count + 1) and recognisable as a signal,
// so JSX can bind it without asking authors to write count().
import {
  computed,
  createEffect,
  markSignal,
  signal,
  untrack,
  type Setter,
} from './signals'

/**
 * type exported from `@devansharora18/tardis-ts`.
 *
 * @example
 * import { StateValue } from '@devansharora18/tardis-ts'
 */
export type StateValue<T> = T & StateGetter<T>

/**
 * interface exported from `@devansharora18/tardis-ts`.
 *
 * @example
 * import { StateGetter } from '@devansharora18/tardis-ts'
 */
export interface StateGetter<T> {
  (): T
  get(): T
  peek(): T
  valueOf(): T
  toString(): string
}

function getter<T>(read: () => T): StateValue<T> {
  const value = (() => read()) as StateGetter<T>
  value.get = () => read()
  value.peek = () => read()
  value.valueOf = () => read()
  value.toString = () => String(read())
  ;(value as unknown as Record<symbol, unknown>)[Symbol.toPrimitive] = (
    hint: string
  ) => {
    const current = read()
    if (hint === 'string') return String(current)
    if (hint === 'number') return Number(current)
    return current
  }
  markSignal(value)
  return new Proxy(value, {
    get(target, property, receiver) {
      if (
        property === 'get' ||
        property === 'peek' ||
        property === 'valueOf' ||
        property === 'toString' ||
        property === Symbol.toPrimitive ||
        property === 'call' ||
        property === 'apply' ||
        property === 'bind'
      ) {
        return Reflect.get(target, property, receiver)
      }
      const current = read()
      if (current !== null && current !== undefined && property in Object(current)) {
        const member = (current as Record<PropertyKey, unknown>)[property]
        return typeof member === 'function' ? member.bind(current) : member
      }
      return Reflect.get(target, property, receiver)
    },
  }) as StateValue<T>
}

/**
 * State for a component. The first value is callable and coerces to its
 * current value; the setter accepts a value or an updater.
 */
export function useState<T>(initial: T | (() => T)): [StateValue<T>, Setter<T>] {
  const start = typeof initial === 'function' ? (initial as () => T)() : initial
  const state = signal(start)
  const read = getter(() => state.get())
  const set: Setter<T> = (next) => {
    const value =
      typeof next === 'function' ? (next as (prev: T) => T)(state.peek()) : next
    state.set(value)
  }
  return [read, set]
}

/** Derived value. Signals inside the factory are tracked automatically. */
export function useMemo<T>(factory: () => T, _deps?: readonly unknown[]): StateValue<T> {
  const memo = computed(factory)
  return getter(() => memo.get())
}

/**
 * Run a side effect. With a dependency array, only those reads are tracked and
 * the effect re-runs when one changes. Returning a function registers cleanup.
 */
export function useEffect(
  effect: () => void | (() => void),
  deps?: readonly unknown[]
): void {
  createEffect(() => {
    if (!deps) return effect()
    for (const dep of deps) {
      if (typeof dep === 'function') (dep as () => unknown)()
      else void dep
    }
    return untrack(effect)
  })
}

/** Stable callback; components run once, so this is the function itself. */
export function useCallback<T extends (...args: never[]) => unknown>(
  callback: T,
  _deps?: readonly unknown[]
): T {
  return callback
}

/** Mutable box that survives updates without triggering a render. */
export function useRef<T>(initial: T): { current: T } {
  return { current: initial }
}

export type { Setter }
