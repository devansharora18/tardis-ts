// Error boundary.
//
// Render errors are caught by try/catch around the content factory. Effects
// created inside the content register this boundary as their error context, so
// later effect failures also switch to the fallback instead of only logging.

import { Fragment, dynamic, jsx } from './jsx'
import { createSignal, withErrorContext } from './signals'
import type { DynamicValue, SceneNode } from './types'

/**
 * interface exported from `@devansharora18/tardis-ts`.
 *
 * @example
 * import { BoundaryProps } from '@devansharora18/tardis-ts'
 */
export interface BoundaryProps {
  /** Renders the protected subtree. Errors thrown here are caught. */
  content: () => SceneNode | null
  /** Renders the error state. Receives the error and a reset callback. */
  fallback?: (error: Error, reset: () => void) => SceneNode
  /** Called when the boundary catches an error. */
  onError?: (error: Error) => void
  /** Called after `reset` clears the error. */
  onReset?: () => void
}

function message(error: Error): SceneNode {
  return jsx(
    'div',
    {
      role: 'alert',
      style: {
        padding: 12,
        borderRadius: 8,
        backgroundColor: '#2a1214',
        color: '#ff7b72',
        fontSize: 14,
      },
    },
    `Something went wrong: ${error.message}`
  )
}

/**
 * Catch render and effect errors and show a fallback.
 *
 * @example
 * import { Boundary } from '@devansharora18/tardis-ts'
 */
export function Boundary(props: BoundaryProps): SceneNode {
  const [error, setError] = createSignal<Error | null>(null)
  const [nonce, setNonce] = createSignal(0)

  const reset = (): void => {
    setError(null)
    setNonce((value) => value + 1)
    props.onReset?.()
  }

  return jsx(Fragment, {}, dynamic(() => {
    nonce()
    const current = error()
    if (current) {
      return props.fallback ? props.fallback(current, reset) : message(current)
    }
    const fail = (reason: unknown): SceneNode => {
      const next =
        reason instanceof Error ? reason : new Error(String(reason))
      setError(next)
      props.onError?.(next)
      return props.fallback ? props.fallback(next, reset) : message(next)
    }
    try {
      return withErrorContext(fail, () => props.content())
    } catch (reason) {
      return fail(reason)
    }
  }))
}
