// Client takeover for server-rendered markup.
//
// The web host runs in adopt mode: patch `create` ops reuse the server nodes
// with the same `data-tardis-ts` id, and style/text/aria ops update them in place.
// Unclaimed server nodes are removed after the first flush. Text is compared
// before and after the takeover to report a mismatch.

import { render } from '../scene/render'
import type { RenderHandle } from '../scene/render'
import { createWebHost } from '../web/dom'

/**
 * interface exported from `@devansharora18/tardis-ts/ssr`.
 *
 * @example
 * import { HydrateOptions } from '@devansharora18/tardis-ts'
 */
export interface HydrateOptions {
  onMismatch?: (server: string, client: string) => void
}

/**
 * interface exported from `@devansharora18/tardis-ts/ssr`.
 *
 * @example
 * import { HydratedApp } from '@devansharora18/tardis-ts'
 */
export interface HydratedApp {
  root: HTMLElement
  dispose(): void
}

/**
 * Mount a client scene over server-rendered markup and warn on text differences.
 *
 * @example
 * import { hydrate } from '@devansharora18/tardis-ts'
 */
export function hydrate(
  factory: () => unknown,
  container: Element,
  options: HydrateOptions = {}
): HydratedApp {
  if (typeof document === 'undefined') {
    throw new Error(
      'tardis-ts: hydrate needs a DOM; use renderToString on the server.\n' +
        '  Cause: hydrate ran without document.\n' +
        '  Fix: call hydrate only in the browser.\n' +
        `  Docs: ${'https://github.com/devansharora18/tardis-ts/blob/main/site/docs/content/reference/errors.md'}#hydrate-no-dom`
    )
  }
  if (!(container instanceof HTMLElement)) {
    throw new Error(
      'tardis-ts: hydrate needs an HTMLElement container.\n' +
        '  Cause: the container is not an HTMLElement.\n' +
        '  Fix: pass document.getElementById("app") or another element.\n' +
        `  Docs: ${'https://github.com/devansharora18/tardis-ts/blob/main/site/docs/content/reference/errors.md'}#hydrate-container`
    )
  }
  const serverText = container.textContent ?? ''
  if (!container.querySelector('[data-tardis-ts="0"]')) {
    container.replaceChildren()
  }
  const host = createWebHost({ container, adopt: true })
  const handle: RenderHandle = render(factory)

  const clientText = container.textContent ?? ''
  if (serverText !== clientText) {
    if (options.onMismatch) options.onMismatch(serverText, clientText)
    else {
      console.warn(
        '[tardis] hydration content mismatch; patched server markup.\n' +
          '  Cause: server and client text differ.\n' +
          '  Fix: make the first client render match the server.\n' +
          `  Docs: https://github.com/devansharora18/tardis-ts/blob/main/site/docs/content/reference/errors.md#hydration-mismatch`
      )
    }
  }

  return {
    root: host.getRootElement(),
    dispose(): void {
      handle.dispose()
      host.dispose()
    },
  }
}
