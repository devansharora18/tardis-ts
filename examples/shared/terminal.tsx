import { jsx } from '@devansharora18/tardis-ts/scene'

export const term = {
  paper: '#000000',
  paper2: '#0a0a0a',
  paper3: '#111111',
  ink: '#ededed',
  muted: '#a1a1a1',
  dim: '#666666',
  rule: '#262626',
  accent: '#ffffff',
  accentInk: '#0a0a0a',
}

function flag(value: unknown): boolean {
  let current = value
  while (typeof current === 'function') current = (current as () => unknown)()
  return Boolean(current)
}

export function TermRule() {
  return <div style={{ height: 1, flexShrink: 0, backgroundColor: term.rule }} />
}

export function TermLabel({ children, id }: { children: unknown; id?: string }) {
  const label = Array.isArray(children) ? children.join('') : children
  return (
    <span id={id} style={{ fontSize: 10, color: term.dim }}>
      {label}
    </span>
  )
}

export function TermButton(props: {
  id?: string
  label: string
  onClick?: () => void
  primary?: boolean | (() => boolean)
  active?: boolean | (() => boolean)
  width?: number
  height?: number
}) {
  const active = flag(props.active)
  const primary = flag(props.primary)
  return (
    <div
      id={props.id}
      role="button"
      tabIndex={0}
      onClick={() => props.onClick?.()}
      style={{
        width: props.width,
        height: props.height ?? 28,
        alignItems: 'center',
        justifyContent: 'center',
        paddingLeft: 10,
        paddingRight: 10,
        backgroundColor: primary ? term.accent : active ? term.paper3 : term.paper2,
        borderWidth: 1,
        borderColor: primary ? term.accent : active ? term.accent : term.rule,
        borderRadius: 6,
      }}
    >
      <span
        style={{
          fontSize: 11,
          fontWeight: 600,
          color: primary ? term.accentInk : active ? term.accent : term.ink,
        }}
      >
        {props.label}
      </span>
    </div>
  )
}

export function TermIconButton(props: {
  id?: string
  label: string
  glyph: string
  onClick?: () => void
}) {
  return (
    <div
      id={props.id}
      role="button"
      tabIndex={0}
      aria-label={props.label}
      onClick={() => props.onClick?.()}
      style={{
        width: 24,
        height: 24,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        borderRadius: 4,
      }}
    >
      <span
        style={{
          width: 24,
          fontSize: 16,
          lineHeight: 20,
          textAlign: 'center',
          color: term.muted,
        }}
      >
        {props.glyph}
      </span>
    </div>
  )
}

export function TermCheck(props: {
  id?: string
  done: boolean | (() => boolean)
  onClick?: () => void
  label: string
}) {
  const done = flag(props.done)
  return (
    <div
      id={props.id}
      role="checkbox"
      tabIndex={0}
      aria-checked={done ? 'true' : 'false'}
      aria-label={props.label}
      onClick={() => props.onClick?.()}
      style={{
        width: 18,
        height: 18,
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        borderWidth: 1,
        borderColor: done ? term.accent : term.rule,
        backgroundColor: done ? term.accent : term.paper2,
        borderRadius: 4,
      }}
    >
      <span
        style={{
          width: 18,
          fontSize: 11,
          fontWeight: 700,
          color: term.accentInk,
          textAlign: 'center',
          lineHeight: '16px',
        }}
      >
        {done ? '✓' : ''}
      </span>
    </div>
  )
}

export function TermPanel(props: {
  id?: string
  title: string
  children: unknown[]
  width?: number
  minWidth?: number
  flexGrow?: number
  flexBasis?: number
}) {
  return (
    <section
      id={props.id}
      style={{
        width: props.width,
        minWidth: props.minWidth,
        flexGrow: props.flexGrow,
        flexBasis: props.flexBasis,
        minHeight: 0,
        backgroundColor: term.paper2,
        borderWidth: 1,
        borderColor: term.rule,
        borderRadius: 8,
      }}
    >
      <div
        style={{
          height: 30,
          flexShrink: 0,
          flexDirection: 'row',
          alignItems: 'center',
          paddingLeft: 12,
          paddingRight: 12,
          backgroundColor: term.paper3,
          borderRadius: 8,
        }}
      >
        <span style={{ fontSize: 10, fontWeight: 600, color: term.muted }}>{props.title}</span>
      </div>
      <TermRule />
      <div style={{ flexGrow: 1, minHeight: 0, padding: 12, gap: 10 }}>
        {props.children}
      </div>
    </section>
  )
}

export function TermFrame(props: {
  id?: string
  title: string
  meta: string
  fill?: boolean
  toolbarId?: string
  toolbar?: unknown[]
  children: unknown[]
  footer: unknown[]
}) {
  return (
    <main
      id={props.id}
      style={{
        width: props.fill ? undefined : 800,
        height: props.fill ? undefined : 600,
        flexGrow: props.fill ? 1 : undefined,
        alignSelf: props.fill ? 'stretch' : undefined,
        minWidth: 0,
        minHeight: 0,
        backgroundColor: term.paper,
        color: term.ink,
        fontFamily: 'Liberation Sans, sans-serif',
        fontSize: 13,
        flexDirection: 'column',
        overflow: 'hidden',
      }}
    >
      <header
        style={{
          height: 44,
          flexShrink: 0,
          flexDirection: 'row',
          alignItems: 'center',
          paddingLeft: 16,
          paddingRight: 16,
          backgroundColor: term.paper2,
        }}
      >
        <span style={{ fontSize: 13, fontWeight: 700, color: term.accent }}>{props.title}</span>
        <span style={{ fontSize: 11, color: term.dim, marginLeft: 12 }}>{props.meta}</span>
        <div style={{ flexGrow: 1 }} />
      </header>
      <TermRule />
      {props.toolbar ? (
        <div
          id={props.toolbarId}
          style={{
            height: 34,
            flexShrink: 0,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 6,
            paddingLeft: 10,
            paddingRight: 10,
            backgroundColor: term.paper2,
          }}
        >
          {props.toolbar}
        </div>
      ) : null}
      {props.toolbar ? <TermRule /> : null}
      <div
        style={{
          flexGrow: 1,
          minHeight: 0,
          flexDirection: 'row',
          gap: 10,
          padding: 10,
        }}
      >
        {props.children}
      </div>
      <TermRule />
      <footer
        style={{
          height: 26,
          flexShrink: 0,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 16,
          paddingLeft: 16,
          paddingRight: 16,
          color: term.dim,
          fontSize: 10,
        }}
      >
        {props.footer}
      </footer>
    </main>
  )
}
