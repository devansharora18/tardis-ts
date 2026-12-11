// Async resource with loading/error/refetch state.
//
// The last request wins: a stale response is ignored if a newer refetch has
// started. Disposal stops state updates and is registered with the owner.

import { createSignal, onCleanup } from './signals'

/**
 * interface exported from `@devansharora18/tardis-ts`.
 *
 * @example
 * import { Resource } from '@devansharora18/tardis-ts'
 */
export interface Resource<T> {
  /** Latest resolved value, or `initial` before the first response. */
  data: () => T | undefined
  /** Last error. Cleared when a new request starts. */
  error: () => Error | undefined
  /** True while a request is in flight. */
  loading: () => boolean
  /** Abort the active request and start again. */
  refetch: () => void
  /** Abort and stop state updates. Registered with the owner. */
  dispose: () => void
}

/**
 * Fetch async data with loading, error, refetch, abort, and last-request-wins.
 *
 * @param fetcher Loads the value. Receives the active request's AbortSignal.
 * @param options `initial` seeds `data` before the first response.
 *
 * @example
 * import { createResource } from '@devansharora18/tardis-ts'
 */
export function createResource<T>(
  fetcher: (signal?: AbortSignal) => Promise<T>,
  options: { initial?: T } = {}
): Resource<T> {
  const [data, setData] = createSignal<T | undefined>(options.initial)
  const [error, setError] = createSignal<Error | undefined>(undefined)
  const [loading, setLoading] = createSignal(true)
  let disposed = false
  let token = 0
  let controller: AbortController | null = null

  const load = (): void => {
    if (disposed) return
    controller?.abort()
    controller = typeof AbortController !== 'undefined' ? new AbortController() : null
    const current = ++token
    setLoading(true)
    setError(undefined)
    fetcher(controller?.signal ?? undefined).then(
      (value) => {
        if (disposed || current !== token) return
        setData(value)
        setLoading(false)
      },
      (reason: unknown) => {
        if (disposed || current !== token) return
        setError(reason instanceof Error ? reason : new Error(String(reason)))
        setLoading(false)
      }
    )
  }

  const dispose = (): void => {
    disposed = true
    token++
    controller?.abort()
    controller = null
  }

  onCleanup(dispose)
  load()

  return { data, error, loading, refetch: load, dispose }
}
