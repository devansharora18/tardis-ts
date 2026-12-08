import { jsx, type SceneNode } from '@devansharora18/tardis-ts/scene'
import { ACCENT, MONO } from './model'
import { openLink } from './actions'

export function underlineText(value: string): string {
  return [...value].map((char) => `${char}\u0332`).join('')
}

export function inline(text: string, base: Record<string, unknown>): SceneNode[] {
  interface Run {
    text: string
    style: Record<string, unknown>
    onClick?: () => void
    underline?: boolean
  }
  const runs: Run[] = []
  const push = (
    value: string,
    style: Record<string, unknown>,
    onClick?: () => void,
    underline = false
  ): void => {
    if (value !== '') runs.push({ text: value, style, onClick, underline })
  }
  const pattern =
    /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[[^\]]+\]\([^)]+\)|<u>[^<]+<\/u>)/g
  let last = 0
  let match: RegExpExecArray | null
  while ((match = pattern.exec(text))) {
    if (match.index > last) push(text.slice(last, match.index), base)
    const token = match[0]
    if (token.startsWith('**')) {
      push(token.slice(2, -2), { ...base, fontWeight: 700 })
    } else if (token.startsWith('`')) {
      push(token.slice(1, -1), {
        ...base,
        fontFamily: MONO,
        fontSize: Number(base.fontSize ?? 15) - 2,
        backgroundColor: '#f3f2f1',
        color: '#8b1e3f',
      })
    } else if (token.startsWith('[')) {
      const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(token)
      if (link) {
        push(
          link[1]!,
          { ...base, color: ACCENT.main },
          () => openLink(link[2]!),
          true
        )
      }
    } else if (token.startsWith('<u>')) {
      push(token.slice(3, -4), base, undefined, true)
    } else {
      push(token.slice(1, -1), { ...base, fontStyle: 'italic' })
    }
    last = match.index + token.length
  }
  if (last < text.length) push(text.slice(last), base)

  const nodes: SceneNode[] = []
  for (const run of runs) {
    const leading = /^\s+/.exec(run.text)?.[0] ?? ''
    if (leading !== '') {
      const previous = nodes[nodes.length - 1]
      if (previous) previous.text += leading
      else {
        nodes.push(
          jsx(
            'span',
            { style: { ...run.style, whiteSpace: 'pre' } },
            leading
          )
        )
      }
    }
    const words = run.text.match(/\S+\s*/g) ?? []
    for (const word of words) {
      const value = run.underline ? underlineText(word) : word
      nodes.push(
        jsx(
          'span',
          {
            style: run.style,
            ...(run.onClick ? { role: 'link', tabIndex: 0, onClick: run.onClick } : {}),
          },
          value
        )
      )
    }
  }
  return nodes
}
