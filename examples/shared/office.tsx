// Original Fluent-class desktop chrome for the example apps.
// Layout follows the familiar ribbon/title/status model; all artwork is drawn
// from primitives here, not copied from any vendor.

import { read } from './read'
import {
  createSignal,
  dynamic,
  jsx,
  useViewport,
  type SceneEvent,
  type SceneNode,
} from '@devansharora18/tardis-ts/scene'

export const officeLight = {
  chrome: '#f3f2f1',
  chromeAlt: '#faf9f8',
  surface: '#ffffff',
  ink: '#201f1e',
  muted: '#605e5c',
  dim: '#8a8886',
  border: '#d2d0ce',
  borderStrong: '#b3b0ad',
  borderSoft: '#e1dfdd',
  hover: '#edebe9',
  tint: '#f3f2f1',
  selection: '#cfe8dc',
  danger: '#a4262c',
}

export const officeDark = {
  chrome: '#1f1d1a',
  chromeAlt: '#262420',
  surface: '#151412',
  ink: '#f3f2f1',
  muted: '#c8c6c4',
  dim: '#9a9895',
  border: '#3d3a36',
  borderStrong: '#5a564f',
  borderSoft: '#2c2a26',
  hover: '#2c2a26',
  tint: '#262420',
  selection: '#1f4d3c',
  danger: '#f1707b',
}

export type OfficeMode = 'light' | 'dark'
const MODE_KEY = 'tardis-ts.office.mode'
const web = typeof document !== 'undefined'

function loadOfficeMode(): OfficeMode {
  if (typeof localStorage === 'undefined') return 'light'
  try {
    return localStorage.getItem(MODE_KEY) === 'dark' ? 'dark' : 'light'
  } catch {
    return 'light'
  }
}

// Web styles use CSS variables, so a theme change repaints without rebuilding a
// single scene node. Native keeps the light palette: it has no CSS cascade.
const [officeMode, setOfficeMode] = createSignal<OfficeMode>(loadOfficeMode())

export function applyOfficeMode(mode: OfficeMode): void {
  if (!web) return
  setOfficeMode(mode)
  const palette = mode === 'dark' ? officeDark : officeLight
  for (const [key, value] of Object.entries(palette)) {
    document.documentElement.style.setProperty(`--office-${key}`, value)
  }
  document.documentElement.dataset.officeTheme = mode
  try {
    localStorage?.setItem(MODE_KEY, mode)
  } catch {
    // memory only
  }
}

export function toggleOfficeMode(): void {
  applyOfficeMode(officeMode() === 'dark' ? 'light' : 'dark')
}

export const officeModeSignal = officeMode
if (web) applyOfficeMode(officeMode())

export const office: typeof officeLight = web
  ? (new Proxy(officeLight, {
      get: (_target, key: string) =>
        `var(--office-${key}, ${officeLight[key as keyof typeof officeLight]})`,
    }) as typeof officeLight)
  : officeLight

export const accentLight = {
  excel: { main: '#107c41', dark: '#0b5e31', tint: '#e2f0d9', soft: '#dff0e7' },
  word: { main: '#185abd', dark: '#12458c', tint: '#deecf9', soft: '#dce9f7' },
  powerpoint: { main: '#c43e1c', dark: '#96300f', tint: '#fbe4dc', soft: '#f8ded5' },
  paint: { main: '#6b4fbb', dark: '#513a94', tint: '#e9e2f7', soft: '#e4dcf5' },
  outlook: { main: '#0f6cbd', dark: '#0a4f8a', tint: '#deecf9', soft: '#dce9f7' },
  access: { main: '#a4373a', dark: '#7c282b', tint: '#f5dfe0', soft: '#f2d8d9' },
  code: { main: '#0078d4', dark: '#005a9e', tint: '#deecf9', soft: '#dce9f7' },
  neutral: { main: '#5c5c5c', dark: '#3d3d3d', tint: '#e8e8e8', soft: '#e3e3e3' },
}
// Tints are mixed against the current surface so they read in both modes.
export const accents: typeof accentLight = web
  ? (new Proxy(accentLight, {
      get: (target, key: string) => {
        const accent = target[key as keyof typeof target]
        if (!accent) return accent
        return {
          main: accent.main,
          dark: accent.dark,
          tint: `color-mix(in oklab, ${accent.main} 14%, var(--office-surface))`,
          soft: `color-mix(in oklab, ${accent.main} 22%, var(--office-surface))`,
        }
      },
    }) as typeof accentLight)
  : accentLight


export type Accent = (typeof accents)[keyof typeof accents]
export type IconName =
  | 'bold'
  | 'italic'
  | 'underline'
  | 'alignLeft'
  | 'alignCenter'
  | 'alignRight'
  | 'fill'
  | 'font'
  | 'table'
  | 'chart'
  | 'paste'
  | 'copy'
  | 'cut'
  | 'undo'
  | 'redo'
  | 'sum'
  | 'percent'
  | 'currency'
  | 'decimal'
  | 'sort'
  | 'filter'
  | 'grid'
  | 'formula'
  | 'comment'
  | 'picture'
  | 'shapes'
  | 'zoom'
  | 'save'
  | 'print'
  | 'check'
  | 'plus'
  | 'minus'
  | 'close'
  | 'more'
  | 'search'
  | 'calendar'
  | 'list'
  | 'settings'
  | 'play'
  | 'page'
  | 'brush'
  | 'boldOff'
  | 'eye'

const GLYPHS: Partial<Record<IconName, string>> = {
  undo: '↶',
  redo: '↷',
  sum: '∑',
  percent: '%',
  currency: '$',
  decimal: '.0',
  sort: '↕',
  filter: '▽',
  formula: 'fx',
  check: '✓',
  plus: '+',
  minus: '−',
  close: '×',
  more: '···',
  search: '⌕',
  calendar: '▦',
  list: '☰',
  settings: '⚙',
  play: '▶',
  page: '▯',
  brush: '◐',
  eye: '◉',
  boldOff: 'B',
}

/** 20px command icon drawn from scene primitives. */
export function Icon(props: {
  name: IconName
  color?: string
  accent?: string
  size?: number
}): SceneNode {
  const size = read(props.size ?? 20)
  const color = read(props.color ?? office.ink)
  const accent = read(props.accent ?? accents.excel.main)
  const name = read(props.name)
  const glyph = GLYPHS[name]
  if (glyph) {
    return jsx(
      'span',
      {
        style: {
          width: size,
          height: size,
          lineHeight: size,
          textAlign: 'center',
          fontSize: name === 'formula' ? Math.max(10, size * 0.58) : size * 0.78,
          fontFamily: name === 'formula' ? 'serif' : 'sans-serif',
          fontStyle: name === 'formula' ? 'italic' : undefined,
          fontWeight: name === 'formula' ? 600 : 400,
          color,
        },
      },
      glyph
    )
  }
  const bar = (top: number, width: number, height = 2): SceneNode =>
    jsx('div', {
      style: {
        position: 'absolute',
        top,
        left: 0,
        width,
        height,
        borderRadius: 1,
        backgroundColor: color,
      },
    })
  const box = (left: number, top: number, width: number, height: number): SceneNode =>
    jsx('div', {
      style: {
        position: 'absolute',
        left,
        top,
        width,
        height,
        borderWidth: 1.5,
        borderColor: color,
        borderRadius: 1,
      },
    })
  const text = (value: string, options?: Record<string, unknown>): SceneNode =>
    jsx(
      'span',
      {
        style: {
          position: 'absolute',
          left: 0,
          top: 0,
          width: size,
          height: size,
          lineHeight: size,
          textAlign: 'center',
          fontSize: size * 0.82,
          color,
          ...options,
        },
      },
      value
    )
  switch (name) {
    case 'bold':
      return text('B', { fontWeight: 700 })
    case 'italic':
      return text('I', { fontStyle: 'italic', fontFamily: 'serif' })
    case 'underline':
      return jsx(
        'div',
        { style: { width: size, height: size, position: 'relative' } },
        text('U', { top: -2 }),
        jsx('div', {
          style: {
            position: 'absolute',
            left: size * 0.28,
            top: size * 0.78,
            width: size * 0.44,
            height: 1.5,
            backgroundColor: color,
          },
        })
      )
    case 'alignLeft':
      return jsx(
        'div',
        { style: { width: size, height: size, position: 'relative' } },
        bar(5, size * 0.78),
        bar(9, size * 0.56),
        bar(13, size * 0.7)
      )
    case 'alignCenter':
      return jsx(
        'div',
        { style: { width: size, height: size, position: 'relative' } },
        bar(5, size * 0.78),
        bar(9, size * 0.5),
        bar(13, size * 0.66)
      )
    case 'alignRight':
      return jsx(
        'div',
        { style: { width: size, height: size, position: 'relative' } },
        bar(5, size * 0.78),
        bar(9, size * 0.56),
        bar(13, size * 0.7)
      )
    case 'fill':
      return jsx(
        'div',
        { style: { width: size, height: size, position: 'relative' } },
        jsx('div', {
          style: {
            position: 'absolute',
            left: size * 0.18,
            top: size * 0.1,
            width: size * 0.6,
            height: size * 0.52,
            backgroundColor: accent,
            borderRadius: 2,
            borderWidth: 1,
            borderColor: color,
          },
        }),
        jsx('div', {
          style: {
            position: 'absolute',
            left: size * 0.1,
            top: size * 0.74,
            width: size * 0.72,
            height: 3,
            backgroundColor: accent,
            borderRadius: 1,
          },
        })
      )
    case 'font':
      return jsx(
        'div',
        { style: { width: size, height: size, position: 'relative' } },
        text('A', { top: -1 }),
        jsx('div', {
          style: {
            position: 'absolute',
            left: size * 0.66,
            top: size * 0.58,
            width: size * 0.26,
            height: 2,
            backgroundColor: accent,
          },
        })
      )
    case 'table':
      return jsx(
        'div',
        { style: { width: size, height: size, position: 'relative' } },
        box(2, 4, size - 4, size - 7),
        jsx('div', {
          style: {
            position: 'absolute',
            left: 3,
            top: size * 0.5,
            width: size - 6,
            height: 1,
            backgroundColor: color,
          },
        }),
        jsx('div', {
          style: {
            position: 'absolute',
            left: size * 0.5,
            top: 5,
            width: 1,
            height: size - 9,
            backgroundColor: color,
          },
        })
      )
    case 'chart':
      return jsx(
        'div',
        { style: { width: size, height: size, position: 'relative' } },
        jsx('div', {
          style: {
            position: 'absolute',
            left: 3,
            top: size * 0.56,
            width: 4,
            height: size * 0.3,
            backgroundColor: color,
          },
        }),
        jsx('div', {
          style: {
            position: 'absolute',
            left: size * 0.4,
            top: size * 0.4,
            width: 4,
            height: size * 0.46,
            backgroundColor: color,
          },
        }),
        jsx('div', {
          style: {
            position: 'absolute',
            left: size * 0.7,
            top: size * 0.24,
            width: 4,
            height: size * 0.62,
            backgroundColor: accent,
          },
        })
      )
    case 'paste':
      return jsx(
        'div',
        { style: { width: size, height: size, position: 'relative' } },
        box(4, 2, size - 8, size - 4),
        jsx('div', {
          style: {
            position: 'absolute',
            left: size * 0.32,
            top: 0,
            width: size * 0.36,
            height: 4,
            backgroundColor: office.chromeAlt,
            borderWidth: 1,
            borderColor: color,
            borderRadius: 1,
          },
        })
      )
    case 'copy':
      return jsx(
        'div',
        { style: { width: size, height: size, position: 'relative' } },
        box(2, 4, size - 7, size - 7),
        box(6, 1, size - 7, size - 7)
      )
    case 'cut':
      return jsx(
        'div',
        { style: { width: size, height: size, position: 'relative' } },
        box(2, 2, 5, 5),
        box(2, size - 7, 5, 5),
        jsx('div', {
          style: {
            position: 'absolute',
            left: size * 0.4,
            top: size * 0.32,
            width: 2,
            height: size * 0.56,
            backgroundColor: color,
          },
        }),
        jsx('div', {
          style: {
            position: 'absolute',
            left: size * 0.6,
            top: size * 0.32,
            width: 2,
            height: size * 0.56,
            backgroundColor: color,
          },
        })
      )
    case 'picture':
      return jsx(
        'div',
        { style: { width: size, height: size, position: 'relative' } },
        box(2, 3, size - 4, size - 6),
        jsx('div', {
          style: {
            position: 'absolute',
            left: size * 0.2,
            top: size * 0.55,
            width: size * 0.28,
            height: size * 0.28,
            backgroundColor: accent,
            borderRadius: 1,
          },
        }),
        jsx('div', {
          style: {
            position: 'absolute',
            right: size * 0.2,
            top: size * 0.4,
            width: size * 0.3,
            height: size * 0.3,
            backgroundColor: office.muted,
          },
        })
      )
    case 'shapes':
      return jsx(
        'div',
        { style: { width: size, height: size, position: 'relative' } },
        box(2, size * 0.5, size * 0.38, size * 0.36),
        jsx('div', {
          style: {
            position: 'absolute',
            left: size * 0.52,
            top: 3,
            width: size * 0.4,
            height: size * 0.4,
            backgroundColor: accent,
            borderRadius: size * 0.2,
          },
        })
      )
    case 'zoom':
      return jsx(
        'div',
        { style: { width: size, height: size, position: 'relative' } },
        jsx('div', {
          style: {
            position: 'absolute',
            left: 2,
            top: 2,
            width: size * 0.56,
            height: size * 0.56,
            borderWidth: 1.5,
            borderColor: color,
            borderRadius: size * 0.28,
          },
        }),
        jsx('div', {
          style: {
            position: 'absolute',
            left: size * 0.56,
            top: size * 0.62,
            width: size * 0.32,
            height: 2,
            backgroundColor: color,
          },
        })
      )
    case 'save':
      return jsx(
        'div',
        { style: { width: size, height: size, position: 'relative' } },
        box(2, 2, size - 4, size - 4),
        jsx('div', {
          style: {
            position: 'absolute',
            left: size * 0.28,
            top: 2,
            width: size * 0.44,
            height: size * 0.3,
            backgroundColor: color,
          },
        })
      )
    case 'print':
      return jsx(
        'div',
        { style: { width: size, height: size, position: 'relative' } },
        box(2, size * 0.42, size - 4, size * 0.34),
        jsx('div', {
          style: {
            position: 'absolute',
            left: size * 0.28,
            top: 2,
            width: size * 0.44,
            height: size * 0.3,
            borderWidth: 1,
            borderColor: color,
          },
        })
      )
    case 'comment':
      return jsx(
        'div',
        { style: { width: size, height: size, position: 'relative' } },
        box(2, 3, size - 4, size * 0.56),
        jsx('div', {
          style: {
            position: 'absolute',
            left: size * 0.25,
            top: size * 0.58,
            width: size * 0.2,
            height: 4,
            backgroundColor: color,
          },
        })
      )
    case 'grid':
      return jsx(
        'div',
        { style: { width: size, height: size, position: 'relative' } },
        ...[
          [2, 2],
          [size * 0.54, 2],
          [2, size * 0.54],
          [size * 0.54, size * 0.54],
        ].map(([left, top], index) =>
          jsx('div', {
            key: index,
            style: {
              position: 'absolute',
              left,
              top,
              width: size * 0.36,
              height: size * 0.36,
              backgroundColor: index === 1 ? accent : color,
              borderRadius: 1,
            },
          })
        )
      )
    default:
      return jsx('span', { style: { width: size, height: size } }, '')
  }
}

export function TitleBar(props: {
  app: string
  initial: string
  file: string | (() => string)
  accent: Accent
  subtitle?: string
}): SceneNode {
  const accent = read(props.accent)
  return jsx(
    'div',
    {
      style: {
        height: 32,
        minHeight: 32,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingLeft: 10,
        paddingRight: 12,
        backgroundColor: office.chrome,
        borderColor: office.borderSoft,
        borderWidth: 1,
      },
    },
    jsx(
      'div',
      {
        style: {
          width: 18,
          height: 18,
          borderRadius: 3,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: accent.main,
        },
      },
      jsx(
        'span',
        { style: { color: '#ffffff', fontSize: 11, fontWeight: 700 } },
        props.initial
      )
    ),
    jsx(
      'span',
      {
        style: {
          fontSize: 12,
          fontWeight: 600,
          color: office.ink,
          whiteSpace: 'nowrap',
          flexShrink: 0,
        },
      },
      props.app
    ),
    jsx('span', { style: { color: office.dim, fontSize: 11 } }, '›'),
    jsx(
      'span',
      {
        style: {
          fontSize: 12,
          color: office.ink,
          whiteSpace: 'nowrap',
          flexShrink: 0,
        },
      },
      dynamic(() => (typeof props.file === 'function' ? props.file() : props.file))
    ),
    jsx('div', { style: { flexGrow: 1 } }),
    jsx(
      'div',
      {
        role: 'button',
        tabIndex: 0,
        'aria-label': 'Toggle dark mode',
        onClick: toggleOfficeMode,
        style: {
          width: 22,
          height: 22,
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: 3,
          borderWidth: 1,
          borderColor: office.borderSoft,
        },
      },
      jsx('span', { style: { fontSize: 12, color: office.muted } }, '◐')
    ),
    props.subtitle
      ? jsx(
          'span',
          { style: { fontSize: 10.5, color: office.muted, marginLeft: 4 } },
          props.subtitle
        )
      : null,
    jsx('div', { style: { flexGrow: 1 } }),
    jsx(
      'div',
      {
        style: {
          width: 24,
          height: 24,
          borderRadius: 12,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#d9e7f7',
        },
      },
      jsx('span', { style: { fontSize: 9, fontWeight: 700, color: '#185abd' } }, 'DA')
    )
  )
}

export function TabStrip(props: {
  tabs: string[]
  active: string
  onSelect: (tab: string) => void
  accent: Accent
}): SceneNode {
  const accent = read(props.accent)
  const tabs = read(props.tabs)
  return jsx(
    'div',
    {
      style: {
        height: 31,
        minHeight: 31,
        flexDirection: 'row',
        alignItems: 'flex-end',
        gap: 1,
        paddingLeft: 10,
        backgroundColor: office.chrome,
        borderColor: office.borderSoft,
        borderWidth: 1,
      },
    },
    ...tabs.map((tab) => {
      const active = tab.toLowerCase() === props.active.toLowerCase()
      return jsx(
        'div',
        {
          key: tab,
          role: 'tab',
          tabIndex: 0,
          'aria-selected': active ? 'true' : 'false',
          onClick: () => props.onSelect(tab.toLowerCase()),
          style: {
            height: 29,
            paddingLeft: 13,
            paddingRight: 13,
            justifyContent: 'center',
            backgroundColor: active ? accent.tint : 'transparent',
            borderColor: active ? accent.main : 'transparent',
            borderWidth: 1,
            borderRadius: 2,
            flexShrink: 0,
          },
        },
        jsx(
          'span',
          {
            style: {
              fontSize: 11.5,
              color: active ? accent.dark : office.ink,
              fontWeight: active ? 600 : 400,
              whiteSpace: 'nowrap',
            },
          },
          tab
        )
      )
    })
  )
}

export function RibbonGroup(props: {
  label: string
  children: unknown | unknown[]
}): SceneNode {
  const label = read(props.label)
  return jsx(
    'div',
    {
      style: {
        flexDirection: 'row',
        alignItems: 'center',
        height: 78,
        paddingLeft: 7,
        paddingRight: 7,
        gap: 3,
        borderColor: office.borderSoft,
        borderWidth: 1,
      },
    },
    jsx(
      'div',
      {
        style: {
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 2,
        },
      },
      jsx(
        'div',
        {
          style: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 2,
            height: 58,
          },
        },
        ...(Array.isArray(props.children) ? props.children : [props.children])
      ),
      jsx(
        'span',
        {
          style: {
            fontSize: 9.5,
            color: office.muted,
            textAlign: 'center',
          },
        },
        label
      )
    )
  )
}

/** Components run once; a getter keeps a toggle button in step with its signal. */
export function flag(value: boolean | (() => boolean) | undefined): boolean {
  return typeof value === 'function' ? value() : value === true
}

/** The web shell ships a generic <title>; name the tab after the app. */
export function setDocumentTitle(title: string): void {
  if (typeof document !== 'undefined') document.title = title
}

export function BigCommand(props: {
  icon: IconName
  label: string
  onClick?: () => void
  accent: Accent
  active?: boolean | (() => boolean)
  disabled?: boolean | (() => boolean)
}): SceneNode {
  const label = read(props.label)
  const icon = read(props.icon)
  const accent = read(props.accent)
  return jsx(
    'div',
    {
      role: 'button',
      tabIndex: 0,
      'aria-label': label,
      'aria-disabled': () => (flag(props.disabled) ? 'true' : 'false'),
      onClick: () => {
        if (!flag(props.disabled)) props.onClick?.()
      },
      style: () => ({
        width: 58,
        height: 56,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 3,
        padding: 2,
        borderRadius: 3,
        backgroundColor: flag(props.active) ? accent.tint : 'transparent',
        borderWidth: 1,
        borderColor: flag(props.active) ? accent.main : 'transparent',
        opacity: flag(props.disabled) ? 0.42 : 1,
      }),
    },
    jsx(Icon, {
      name: icon,
      accent: accent.main,
      size: 22,
    }),
    jsx(
      'span',
      {
        style: {
          fontSize: 9.5,
          color: office.ink,
          textAlign: 'center',
          lineHeight: 11,
        },
      },
      label
    )
  )
}

export function SmallCommand(props: {
  icon: IconName
  label?: string
  ariaLabel?: string
  onClick?: () => void
  accent: Accent
  active?: boolean | (() => boolean)
  disabled?: boolean | (() => boolean)
  width?: number
}): SceneNode {
  const label = read(props.label)
  const ariaLabel = read(props.ariaLabel ?? label ?? read(props.icon))
  const icon = read(props.icon)
  const accent = read(props.accent)
  const width = read(props.width)
  return jsx(
    'div',
    {
      role: 'button',
      tabIndex: 0,
      'aria-label': ariaLabel,
      'aria-disabled': () => (flag(props.disabled) ? 'true' : 'false'),
      onClick: () => {
        if (!flag(props.disabled)) props.onClick?.()
      },
      style: () => ({
        width,
        height: 22,
        minWidth: 22,
        flexShrink: 0,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        paddingLeft: 3,
        paddingRight: 4,
        borderRadius: 3,
        backgroundColor: flag(props.active) ? accent.tint : 'transparent',
        borderWidth: 1,
        borderColor: flag(props.active) ? accent.main : 'transparent',
        opacity: flag(props.disabled) ? 0.42 : 1,
      }),
    },
    jsx(Icon, {
      name: icon,
      accent: accent.main,
      size: 15,
    }),
    label
      ? jsx(
          'span',
          { style: { fontSize: 10, color: office.ink, whiteSpace: 'nowrap' } },
          label
        )
      : null
  )
}

/** One row above ~1180 px, two wrapped rows below it. */
export const RIBBON_TALL = 164

export function ribbonHeight(width: number, wrap = true): number {
  return wrap && width < 1180 ? RIBBON_TALL : 82
}

/** Ribbons fit one row by default; dense command sets opt into wrapping. */
export function Ribbon(props: {
  children: SceneNode[]
  accent: Accent
  wrap?: boolean
}): SceneNode {
  const viewport = useViewport()
  const wrap = read(props.wrap ?? true)
  const accent = read(props.accent)
  return jsx(
    'div',
    {
      style: () => ({
        height: ribbonHeight(viewport.width(), wrap),
        minHeight: ribbonHeight(viewport.width(), wrap),
        flexDirection: 'row',
        flexWrap: wrap ? 'wrap' : 'nowrap',
        alignItems: 'stretch',
        alignContent: 'flex-start',
        paddingLeft: 6,
        paddingTop: 1,
        // A dense command set can wrap instead of clipping the right-hand
        // commands; a compact ribbon scrolls when it gets too narrow.
        overflow: wrap ? 'hidden' : 'auto',
        backgroundColor: office.chromeAlt,
        borderColor: office.borderSoft,
        borderWidth: 1,
      }),
    },
    ...props.children
  )
}

export function ToolbarButton(props: {
  icon: IconName
  label?: string
  onClick?: () => void
  accent: Accent
  active?: boolean | (() => boolean)
  disabled?: boolean | (() => boolean)
  width?: number
}): SceneNode {
  const label = read(props.label)
  const icon = read(props.icon)
  const accent = read(props.accent)
  const width = read(props.width)
  return jsx(
    'div',
    {
      role: 'button',
      tabIndex: 0,
      'aria-label': label,
      'aria-disabled': () => (flag(props.disabled) ? 'true' : 'false'),
      onClick: () => {
        if (!flag(props.disabled)) props.onClick?.()
      },
      style: () => ({
        width,
        height: 27,
        minWidth: 27,
        flexShrink: 0,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        paddingLeft: 6,
        paddingRight: 7,
        borderRadius: 3,
        backgroundColor: flag(props.active) ? accent.tint : 'transparent',
        borderWidth: 1,
        borderColor: flag(props.active) ? accent.main : 'transparent',
        opacity: flag(props.disabled) ? 0.42 : 1,
      }),
    },
    jsx(Icon, { name: icon, accent: accent.main, size: 16 }),
    label
      ? jsx(
          'span',
          { style: { fontSize: 11, color: office.ink, whiteSpace: 'nowrap' } },
          props.label
        )
      : null
  )
}

export function Toolbar(props: {
  accent: Accent
  children: SceneNode | SceneNode[]
  label?: string
}): SceneNode {
  const label = read(props.label)
  return jsx(
    'div',
    {
      style: {
        height: 39,
        minHeight: 39,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 2,
        paddingLeft: 8,
        paddingRight: 8,
        backgroundColor: office.chromeAlt,
        borderColor: office.borderSoft,
        borderWidth: 1,
      },
    },
    label
      ? jsx(
          'span',
          {
            style: {
              fontSize: 9.5,
              color: office.muted,
              marginRight: 6,
              textTransform: 'uppercase',
            },
          },
          label
        )
      : null,
    ...(Array.isArray(props.children) ? props.children : [props.children])
  )
}

export function DesktopApp(props: {
  app: string
  initial: string
  file: string | (() => string)
  accent: Accent
  toolbar?: unknown
  statusLeft?: SceneNode | string
  statusCenter?: SceneNode | string
  statusRight?: SceneNode | string
  zoom?: number | (() => number)
  /** Stretch to the full viewport instead of sizing to the app content. */
  fill?: boolean
  height?: number | (() => number)
  onKeyDown?: (event: SceneEvent) => void
  children: SceneNode | SceneNode[]
}): SceneNode {
  setDocumentTitle(props.app)
  const accent = read(props.accent)
  const height = (): number | undefined =>
    typeof props.height === 'function' ? props.height() : props.height
  return jsx(
    'div',
    {
      style: () => ({
        flexGrow: 1,
        flexDirection: 'column',
        backgroundColor: office.chrome,
        color: office.ink,
        fontSize: 12,
        fontFamily: 'sans-serif',
        minHeight: 0,
        overflow: 'hidden',
        ...(props.fill ? { alignSelf: 'stretch', width: '100%', flexBasis: 0 } : {}),
        ...(height() === undefined ? {} : { height: height(), maxHeight: height() }),
      }),
      onKeyDown: props.onKeyDown,
    },
    jsx(TitleBar, {
      app: props.app,
      initial: props.initial,
      file: props.file,
      accent,
    }),
    props.toolbar ?? null,
    jsx(
      'div',
      {
        style: {
          flexGrow: 1,
          flexDirection: 'column',
          minHeight: 0,
          backgroundColor: office.chrome,
        },
      },
      ...(Array.isArray(props.children) ? props.children : [props.children])
    ),
    jsx(StatusBar, {
      accent,
      left: props.statusLeft,
      center: props.statusCenter,
      right: props.statusRight,
      zoom: props.zoom,
    })
  )
}

export function StatusBar(props: {
  accent: Accent
  left?: SceneNode | string
  center?: SceneNode | string
  right?: SceneNode | string
  zoom?: number | (() => number)
}): SceneNode {
  const accent = read(props.accent)
  const content = (value: SceneNode | string | undefined): SceneNode => {
    if (value === undefined) return jsx('span', {})
    if (typeof value === 'string') {
      return jsx('span', { style: { color: '#ffffff', fontSize: 10.5 } }, value)
    }
    return value
  }
  return jsx(
    'div',
    {
      style: {
        height: 23,
        minHeight: 23,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 18,
        paddingLeft: 12,
        paddingRight: 10,
        backgroundColor: accent.main,
      },
    },
    content(props.left),
    jsx('div', { style: { flexGrow: 1, flexDirection: 'row', justifyContent: 'flex-end', gap: 18 } },
      content(props.center)
    ),
    content(props.right),
    jsx(
      'div',
      { style: { flexDirection: 'row', alignItems: 'center', gap: 6 } },
      jsx(
        'span',
        { style: { color: '#ffffff', fontSize: 10.5 } },
        dynamic(() => {
          const value =
            typeof props.zoom === 'function'
              ? props.zoom()
              : props.zoom ?? 100
          return `${Math.round(value)}%`
        })
      ),
      jsx('div', {
        style: {
          width: 52,
          height: 2,
          backgroundColor: '#ffffff66',
          borderRadius: 1,
        },
      }),
      jsx('div', {
        style: {
          width: 5,
          height: 10,
          backgroundColor: '#ffffff',
          borderRadius: 2,
        },
      })
    )
  )
}

export function OfficeApp(props: {
  app: string
  initial: string
  file: string | (() => string)
  accent: Accent
  tabs: string[]
  activeTab: () => string
  onTab: (tab: string) => void
  renderRibbon: (tab: string) => SceneNode
  statusLeft?: SceneNode | string
  statusCenter?: SceneNode | string
  statusRight?: SceneNode | string
  zoom?: number | (() => number)
  /** Stretch to the full viewport instead of sizing to the app content. */
  fill?: boolean
  height?: number | (() => number)
  onKeyDown?: (event: SceneEvent) => void
  children: SceneNode | SceneNode[]
}): SceneNode {
  setDocumentTitle(props.app)
  const accent = read(props.accent)
  const tabs = read(props.tabs)
  const height = (): number | undefined =>
    typeof props.height === 'function' ? props.height() : props.height
  return jsx(
    'div',
    {
      style: () => ({
        flexGrow: 1,
        flexDirection: 'column',
        backgroundColor: office.chrome,
        color: office.ink,
        fontSize: 12,
        fontFamily: 'sans-serif',
        minHeight: 0,
        overflow: 'hidden',
        ...(props.fill ? { alignSelf: 'stretch', width: '100%', flexBasis: 0 } : {}),
        ...(height() === undefined ? {} : { height: height(), maxHeight: height() }),
      }),
      onKeyDown: props.onKeyDown,
    },
    jsx(TitleBar, {
      app: props.app,
      initial: props.initial,
      file: props.file,
      accent,
    }),
    dynamic(() =>
      jsx(TabStrip, {
        tabs,
        active: props.activeTab(),
        onSelect: props.onTab,
        accent,
      })
    ),
    dynamic(() => props.renderRibbon(props.activeTab())),
    jsx(
      'div',
      {
        style: {
          flexGrow: 1,
          flexDirection: 'column',
          minHeight: 0,
          backgroundColor: office.chrome,
        },
      },
      ...(Array.isArray(props.children) ? props.children : [props.children])
    ),
    jsx(StatusBar, {
      accent,
      left: props.statusLeft,
      center: props.statusCenter,
      right: props.statusRight,
      zoom: props.zoom,
    })
  )
}
