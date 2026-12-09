// Scene model shared by the JS runtime and the Rust core.

export type NodeKind = 'view' | 'text' | 'richText' | 'image' | 'scroll' | 'fragment'

export interface RichRun {
  text: string
  bold?: boolean
  italic?: boolean
  underline?: boolean
  family?: string
  size?: number
  color?: string
}

export interface RichSelection {
  anchor: number
  caret: number
  focused: boolean
  selectionColor?: string
  caretColor?: string
}

export interface SceneEvent {
  type: string
  phase?: 'down' | 'up' | 'move'
  node?: number
  x?: number
  y?: number
  localX?: number
  localY?: number
  /** UTF-16 caret offset when the pointer hits a rich text node. */
  textOffset?: number
  button?: number
  key?: string
  value?: string
  text?: string
  composition?: 'start' | 'update' | 'end'
  composing?: boolean
  action?: string
  replace?: boolean
  preventDefault?: () => void
  defaultPrevented?: boolean
  dx?: number
  dy?: number
  width?: number
  height?: number
  repeat?: boolean
  mods?: { ctrl: boolean; shift: boolean; alt: boolean; meta: boolean }
  [key: string]: unknown
}

export type EventHandler = (event: SceneEvent) => void

export interface DynamicValue {
  readonly __tardisTsDynamic: true
  readonly fn: () => unknown
}

export interface SceneNode {
  id: number
  kind: NodeKind
  tag: string
  a11y: Record<string, string | number | boolean>
  parent: SceneNode | null
  children: SceneNode[]
  style: Record<string, unknown>
  text: string
  runs: RichRun[]
  selection: RichSelection | null
  src: string
  fit: string | null
  key: string | number | null
  handlers: Partial<Record<string, EventHandler>>
  attached: boolean
  pending: DynamicValue | null
  dispose: (() => void) | null
  contentDispose: (() => void) | null
}

export type HostOp =
  | {
      op: 'create'
      id: number
      kind: NodeKind
      tag: string
      parent: number
      index: number
    }
  | {
      op: 'a11y'
      id: number
      props: Record<string, string | number | boolean | null>
    }
  | { op: 'focus'; id: number | null }
  | { op: 'destroy'; id: number }
  | { op: 'insert'; id: number; parent: number; index: number }
  | { op: 'style'; id: number; props: Record<string, unknown> }
  | { op: 'text'; id: number; value: string }
  | { op: 'runs'; id: number; runs: RichRun[] }
  | {
      op: 'selection'
      id: number
      anchor: number
      caret: number
      focused: boolean
      selectionColor?: string
      caretColor?: string
    }
  | { op: 'image'; id: number; src: string; fit: string }
  | { op: 'scroll'; id: number; x: number; y: number }

export interface Patch {
  v: 0
  frame: number
  ops: HostOp[]
}

export type Style = Record<string, unknown>
