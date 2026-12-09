import { jsx, type SceneNode } from '@devansharora18/tardis-ts/scene'
import { highlightCode } from '../landing/lib/highlight'

type Block =
  | { type: 'h'; level: number; text: string; id: string }
  | { type: 'p'; text: string }
  | { type: 'code'; text: string; lang: string }
  | { type: 'li'; text: string }
  | { type: 'quote'; text: string }
  | { type: 'rule' }
  | { type: 'table'; rows: string[][] }

export function parseDoc(source: string): Block[] {
  const lines = source.replace(/\r\n?/g, '\n').split('\n')
  const blocks: Block[] = []
  let code: string[] | null = null
  let lang = ''
  let index = 0
  while (index < lines.length) {
    const line = lines[index]!
    if (line.trim().startsWith('```')) {
      if (code) {
        blocks.push({ type: 'code', text: code.join('\n'), lang })
        code = null
        lang = ''
      } else {
        code = []
        lang = line.trim().slice(3).trim()
      }
      index += 1
      continue
    }
    if (code) {
      code.push(line)
      index += 1
      continue
    }
    if (line.trim() === '') {
      index += 1
      continue
    }
    const heading = /^(#{1,4})\s+(.*)$/.exec(line)
    if (heading) {
      blocks.push({
        type: 'h',
        level: heading[1]!.length,
        text: heading[2]!,
        id: slugify(heading[2]!),
      })
      index += 1
      continue
    }
    if (line.trim() === '---') {
      blocks.push({ type: 'rule' })
      index += 1
      continue
    }
    if (line.trim().startsWith('|')) {
      const rows: string[][] = []
      while (index < lines.length && lines[index]!.trim().startsWith('|')) {
        const raw = lines[index]!.trim()
        if (!/^\|?[\s:-]+\|[\s:|-]+$/.test(raw)) {
          rows.push(
            raw
              .replace(/^\|/, '')
              .replace(/\|$/, '')
              .split('|')
              .map((cell) => cell.trim())
          )
        }
        index += 1
      }
      blocks.push({ type: 'table', rows })
      continue
    }
    const quote = /^>\s?(.*)$/.exec(line)
    if (quote) {
      blocks.push({ type: 'quote', text: quote[1]! })
      index += 1
      continue
    }
    const bullet = /^\s*[-*+]\s+(.*)$/.exec(line)
    if (bullet) {
      blocks.push({ type: 'li', text: bullet[1]! })
      index += 1
      continue
    }
    const paragraph: string[] = [line.trim()]
    index += 1
    while (
      index < lines.length &&
      lines[index]!.trim() !== '' &&
      !/^(#{1,4})\s|^```|^\s*[-*+]\s|^>|^\|/.test(lines[index]!)
    ) {
      paragraph.push(lines[index]!.trim())
      index += 1
    }
    blocks.push({ type: 'p', text: paragraph.join(' ') })
  }
  return blocks
}

function slugify(text: string): string {
  return (
    text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'section'
  )
}

function inline(text: string, file = ''): SceneNode[] {
  const parts: SceneNode[] = []
  const regex = /\[([^\]]+)\]\(([^)]+)\)|`([^`]+)`|\*\*([^*]+)\*\*/g
  let last = 0
  let match: RegExpExecArray | null
  while ((match = regex.exec(text))) {
    if (match.index > last) {
      parts.push(jsx('span', {}, text.slice(last, match.index)))
    }
    if (match[1]) {
      const href = docHref(match[2]!, file)
      parts.push(
        jsx(
          'a',
          {
            className: 'doc-link-inline',
            href,
            ...(href.startsWith('http') ? { target: '_blank', rel: 'noreferrer' } : {}),
          },
          match[1]
        )
      )
    } else if (match[3]) {
      parts.push(jsx('span', { className: 'inline-code' }, match[3]))
    } else {
      parts.push(jsx('strong', {}, match[4]!))
    }
    last = match.index + match[0].length
  }
  if (last < text.length) parts.push(jsx('span', {}, text.slice(last)))
  return parts
}

// Repository-relative links become GitHub links; the docs site cannot serve
// arbitrary files, and a dead link is worse than leaving the page.
function docHref(target: string, file = ''): string {
  if (/^https?:/i.test(target) || target.startsWith('#')) return target
  const [pathPart, hash] = target.split('#')
  const parts = (file.includes('/') ? file.split('/').slice(0, -1) : []).concat(
    (pathPart ?? '').split('/')
  )
  const resolved: string[] = []
  for (const part of parts) {
    if (part === '' || part === '.') continue
    if (part === '..') resolved.pop()
    else resolved.push(part)
  }
  const rel = resolved.join('/')
  if (rel.endsWith('.md')) {
    return `#${rel.replace(/\.md$/, '')}${hash ? `#${hash}` : ''}`
  }
  if (rel.endsWith('.png')) return `./${rel}`
  return `https://github.com/devansharora18/tardis-ts/blob/main/${rel}`
}

export function Markdown(props: { source: string; file?: string }): SceneNode {
  const blocks = parseDoc(props.source)
  return jsx(
    'div',
    { className: 'doc-body' },
    ...blocks.map((block, index) => {
      if (block.type === 'h') {
        if (block.level === 1) return null
        if (block.level === 2) {
          return jsx(
            'h2',
            { key: index, className: block.id },
            block.text
          )
        }
        if (block.level === 3) {
          return jsx('h3', { key: index, className: block.id }, block.text)
        }
        return jsx('h4', { key: index }, block.text)
      }
      if (block.type === 'code') {
        return jsx(
          'div',
          { key: index, className: 'code-block' },
          ...highlightCode(block.text, block.lang).map((tokens, lineIndex) =>
            jsx(
              'div',
              { key: lineIndex, className: 'cl' },
              ...tokens.map((token, tokenIndex) =>
                jsx(
                  'span',
                  { key: tokenIndex, className: `tok-${token.kind}` },
                  token.text
                )
              )
            )
          )
        )
      }
      if (block.type === 'li') {
        return jsx(
          'div',
          { key: index, className: 'doc-li' },
          jsx('span', { className: 'doc-bullet' }, '•'),
          jsx('span', {}, ...inline(block.text, props.file ?? ''))
        )
      }
      if (block.type === 'quote') {
        return jsx('div', { key: index, className: 'doc-quote' }, ...inline(block.text, props.file ?? ''))
      }
      if (block.type === 'rule') {
        return jsx('div', { key: index, className: 'doc-rule' })
      }
      if (block.type === 'table') {
        const [head, ...body] = block.rows
        if (!head) return null
        return jsx(
          'div',
          { key: index, className: 'table-wrap' },
          jsx(
            'div',
            { className: 'doc-table' },
            jsx(
              'div',
              { className: 'doc-row doc-head' },
              ...head.map((cell) => jsx('span', { key: cell }, cell))
            ),
            ...body.map((row, rowIndex) =>
              jsx(
                'div',
                { key: rowIndex, className: 'doc-row' },
                ...row.map((cell, cellIndex) =>
                  jsx('span', { key: cellIndex }, cell)
                )
              )
            )
          )
        )
      }
      return jsx('div', { key: index, className: 'doc-p' }, ...inline(block.text, props.file ?? ''))
    })
  )
}

export function outline(source: string): Array<{ id: string; text: string }> {
  return parseDoc(source)
    .filter((block) => block.type === 'h' && block.level === 2)
    .map((block) => ({
      id: block.type === 'h' ? block.id : '',
      text: block.type === 'h' ? block.text : '',
    }))
}
