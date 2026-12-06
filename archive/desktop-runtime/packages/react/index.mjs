// @tardis/react — a React 19 reconciler over the napi NativeDocument.
//
// This is the first host: elements are created through the native Blitz DOM and
// rendered to a PNG. Event props are accepted but not dispatched yet; input/IME
// and the window loop are the next M1 slice.
import React from 'react'
import Reconciler from 'react-reconciler'
import constants from 'react-reconciler/constants.js'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const { NativeDocument, NativeWindow } = require('../../node/tardis.node')

const UNITLESS = new Set([
  'opacity',
  'zIndex',
  'flex',
  'flexGrow',
  'flexShrink',
  'order',
  'lineHeight',
  'fontWeight',
  'zoom',
])

function kebab(name) {
  return name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)
}

function styleToCss(style) {
  return Object.entries(style)
    .filter(([, value]) => value != null && value !== false)
    .map(([name, value]) => {
      const cssValue = typeof value === 'number' && !UNITLESS.has(name) ? `${value}px` : String(value)
      return `${kebab(name)}:${cssValue}`
    })
    .join(';')
}

function applyProps(doc, handle, oldProps, newProps) {
  for (const key of Object.keys(oldProps)) {
    if (key === 'children' || key === 'key' || key === 'ref' || key.startsWith('on')) continue
    if (!(key in newProps)) {
      doc.removeAttribute(handle, key === 'className' ? 'class' : key)
    }
  }
  for (const [key, value] of Object.entries(newProps)) {
    if (key === 'children' || key === 'key' || key === 'ref' || key.startsWith('on')) continue
    if (value == null || value === false) continue
    if (key === 'style') {
      doc.setAttribute(handle, 'style', styleToCss(value))
    } else if (key === 'className') {
      doc.setAttribute(handle, 'class', String(value))
    } else {
      doc.setAttribute(handle, key, String(value))
    }
  }
}

const instanceProps = new WeakMap()
let pendingCommit = null

function makeInstance(doc, type, props) {
  const handle = doc.createElement(type)
  applyProps(doc, handle, {}, props)
  const instance = { doc, handle, type, props }
  if (!instanceProps.has(doc)) instanceProps.set(doc, new Map())
  instanceProps.get(doc).set(handle, instance)
  return instance
}

function syncInputValue(doc, child) {
  const instance = instanceProps.get(doc)?.get(child.handle)
  if (!instance || (instance.type !== 'textarea' && instance.type !== 'input')) return
  if (instance.props.value == null) return
  doc.setAttribute(child.handle, 'value', String(instance.props.value))
}

const hostConfig = {
  rendererVersion: '0.0.0',
  rendererPackageName: '@tardis/react',
  supportsMutation: true,
  supportsPersistence: false,
  supportsHydration: false,
  isPrimaryRenderer: false,
  noTimeout: -1,
  scheduleTimeout: setTimeout,
  cancelTimeout: clearTimeout,
  supportsMicrotasks: true,
  scheduleMicrotask: queueMicrotask,
  getRootHostContext: () => ({}),
  getChildHostContext: () => ({}),
  getPublicInstance: (instance) => instance,
  prepareForCommit: () => null,
  resetAfterCommit: () => {
    if (pendingCommit) {
      const resolve = pendingCommit
      pendingCommit = null
      resolve()
    }
  },
  createInstance(type, props, rootContainer) {
    return makeInstance(rootContainer, type, props)
  },
  createTextInstance(text, rootContainer) {
    return { doc: rootContainer, handle: rootContainer.createText(String(text)) }
  },
  appendInitialChild(parent, child) {
    parent.doc.appendChild(parent.handle, child.handle)
  },
  finalizeInitialChildren: () => false,
  shouldSetTextContent: () => false,
  prepareUpdate: () => true,
  commitUpdate(instance, _type, oldProps, newProps) {
    applyProps(instance.doc, instance.handle, oldProps, newProps)
    instance.props = newProps
  },
  commitTextUpdate(textInstance, _oldText, newText) {
    textInstance.doc.updateText(textInstance.handle, String(newText))
  },
  appendChild(parent, child) {
    parent.doc.appendChild(parent.handle, child.handle)
    syncInputValue(parent.doc, child)
  },
  appendChildToContainer(container, child) {
    container.appendChild(container.body(), child.handle)
    syncInputValue(container, child)
  },
  insertBefore(parent, child, before) {
    parent.doc.insertBefore(parent.handle, child.handle, before.handle)
    syncInputValue(parent.doc, child)
  },
  insertInContainerBefore(container, child, before) {
    container.insertBefore(container.body(), child.handle, before.handle)
    syncInputValue(container, child)
  },
  removeChild(parent, child) {
    parent.doc.removeChild(parent.handle, child.handle)
  },
  removeChildFromContainer(container, child) {
    container.removeChild(container.body(), child.handle)
  },
  resetTextContent() {},
  hideInstance(instance) {
    instance.doc.setAttribute(instance.handle, 'style', 'display:none')
  },
  unhideInstance(instance) {
    instance.doc.removeAttribute(instance.handle, 'style')
  },
  hideTextInstance() {},
  unhideTextInstance() {},
  clearContainer(container) {
    container.clear()
  },
  getCurrentUpdatePriority: () => constants.DefaultEventPriority,
  setCurrentUpdatePriority: () => {},
  resolveUpdatePriority: () => constants.DefaultEventPriority,
  getInstanceFromNode: () => null,
  preparePortalMount: () => {},
  beforeActiveInstanceBlur: () => {},
  afterActiveInstanceBlur: () => {},
  detachDeletedInstance: () => {},
  maySuspendCommit: () => false,
  preloadInstance: () => true,
  startSuspendingCommit: () => {},
  suspendInstance: () => {},
  waitForCommitToBeReady: () => null,
  getSuspendedCommitReason: () => null,
  NotPendingTransition: null,
  HostTransitionContext: React.createContext(null),
  resolveEventType: () => null,
  resolveEventTimeStamp: () => -1.1,
  shouldAttemptEagerTransition: () => false,
  trackSchedulerEvent: () => {},
  resetFormInstance: () => {},
}

const reconciler = Reconciler(hostConfig)

function smallestInstanceAt(doc, x, y) {
  if (typeof doc.boundingRect !== 'function') return null
  let best = null
  let bestArea = Infinity
  for (const instance of instanceProps.get(doc)?.values() ?? []) {
    let rect
    try {
      rect = doc.boundingRect(instance.handle)
    } catch {
      continue
    }
    if (!rect) continue
    const [rx, ry, rw, rh] = rect
    if (x < rx || y < ry || x > rx + rw || y > ry + rh) continue
    const area = rw * rh
    if (area < bestArea) {
      best = instance.handle
      bestArea = area
    }
  }
  return best
}

function dispatchTarget(doc, target, type = 'click') {
  let stopped = false
  const event = {
    type,
    target,
    currentTarget: null,
    preventDefault() {},
    stopPropagation() {
      stopped = true
    },
  }
  let node = target
  reconciler.flushSyncFromReconciler(() => {
    while (node != null && !stopped) {
      const instance = instanceProps.get(doc)?.get(node)
      const handler = instance?.props?.[`on${type[0].toUpperCase()}${type.slice(1)}`]
      if (typeof handler === 'function') {
        event.currentTarget = node
        handler(event)
      }
      node = doc.parent(node)
    }
  })
  reconciler.flushSyncWork()
  return true
}

function dispatchInput(doc, target, value) {
  const instance = instanceProps.get(doc)?.get(target)
  const handler = instance?.props?.onChange ?? instance?.props?.onInput
  if (typeof handler !== 'function') return
  const event = {
    type: 'input',
    target: { value },
    currentTarget: target,
    preventDefault() {},
    stopPropagation() {},
  }
  reconciler.flushSyncFromReconciler(() => {
    handler(event)
    reconciler.flushSyncWork()
  })
}

export function createRoot(document) {
  const doc = document ?? new NativeDocument('', 1280, 800)
  const container = reconciler.createContainer(
    doc,
    constants.LegacyRoot,
    null,
    false,
    null,
    'tardis',
    console.error,
    console.error,
    console.error,
    null,
  )
  return {
    document: doc,
    render(element) {
      reconciler.flushSyncFromReconciler(() => {
        reconciler.updateContainerSync(element, container, null, null)
        reconciler.flushSyncWork()
      })
    },
    unmount() {
      reconciler.updateContainer(null, container, null, null)
    },
    renderPng() {
      return doc.renderPng()
    },
    scroll(y) {
      doc.setViewportScroll(y)
      return doc.renderPng()
    },
    pollEvents() {
      let count = 0
      for (;;) {
        const raw = typeof doc.pollEvent === 'function' ? doc.pollEvent() : null
        if (!raw) break
        const event = JSON.parse(raw)
        if (event.type === 'click') dispatchTarget(doc, event.target, 'click')
        if (event.type === 'input') dispatchInput(doc, event.target, event.value)
        count += 1
      }
      return count
    },
    async dispatchClick(x, y) {
      if (typeof doc.dispatchClick === 'function') {
        doc.dispatchClick(x, y)
        await new Promise((resolve) => setTimeout(resolve, 0))
        return this.pollEvents() > 0
      }
      const direct = doc.elementFromPoint(x, y)
      const best = smallestInstanceAt(doc, x, y)
      const target = best ?? direct
      if (target == null) return false
      const invoked = dispatchTarget(doc, target, 'click')
      if (invoked) {
        await new Promise((resolve) => {
          pendingCommit = resolve
          setTimeout(resolve, 50)
        })
      }
      return true
    },
  }
}

export function mount(element, options = {}) {
  const width = options.width ?? 1280
  const height = options.height ?? 800
  const window = new NativeWindow(width, height)
  const root = createRoot(window)
  root.render(element)
  let stopped = false
  let eventDriven = false
  try {
    if (typeof window.setEventCallback === 'function') {
      window.setEventCallback(() => {
        if (!stopped) root.pollEvents()
      })
      eventDriven = true
    }
  } catch {
    // Older addons fall back to the polling timer below.
  }
  const timer = setInterval(() => {
    if (!eventDriven) root.pollEvents()
    if (!window.isOpen()) {
      stopped = true
      clearInterval(timer)
      options.onClose?.()
    }
  }, eventDriven ? 50 : 16)
  return {
    window,
    root,
    stop() {
      stopped = true
      clearInterval(timer)
      window.close()
    },
    capture() {
      return window.renderPng()
    },
  }
}

export function renderToBuffer(element, options = {}) {
  const width = options.width ?? 1280
  const height = options.height ?? 800
  const doc = new NativeDocument('<style>body{margin:0;background:#fff}</style>', width, height)
  const root = createRoot(doc)
  root.render(element)
  return doc.renderPng()
}

export { NativeDocument, NativeWindow }
