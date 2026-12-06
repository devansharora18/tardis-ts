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
  return <div style={{ height: 1, backgroundColor: term.rule }} />
}

export function TermLabel({ children }: { children: unknown }) {
  return (
    <span style={{ fontSize: 10, color: term.dim, fontFamily: '"Liberation Mono", monospace' }}>
      {children}
    </span>
  )
}

export function TermButton(props: {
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
  label: string
  glyph: string
  onClick?: () => void
}) {
  return (
    <div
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
  done: boolean | (() => boolean)
  onClick?: () => void
  label: string
}) {
  const done = flag(props.done)
  return (
    <div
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
  title: string
  children: unknown[]
  width?: number
  flexGrow?: number
}) {
  return (
    <section
      style={{
        width: props.width,
        flexGrow: props.flexGrow,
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
  title: string
  meta: string
  children: unknown[]
  footer: unknown[]
}) {
  return (
    <main
      style={{
        width: 800,
        height: 600,
        backgroundColor: term.paper,
        color: term.ink,
        fontFamily: 'Liberation Sans, sans-serif',
        fontSize: 13,
        flexDirection: 'column',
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
        <span style={{ fontSize: 10, color: term.dim }}>native · rust</span>
      </header>
      <TermRule />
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
