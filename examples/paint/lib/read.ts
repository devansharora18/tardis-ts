export function read<T>(value: T | (() => T)): T {
  let current: unknown = value
  while (typeof current === 'function') current = (current as () => unknown)()
  return current as T
}
