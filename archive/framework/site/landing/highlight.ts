// Small TSX highlighter shared by the Next.js reference and the Tardis TS port,
// so both renders emit the same tokens. Not a parser: enough for the samples on
// the landing page.

export type TokenKind = 'plain' | 'key' | 'str' | 'com' | 'tag' | 'num' | 'fn' | 'attr' | 'punct'

export interface Token {
  text: string
  kind: TokenKind
}

const KEYWORDS = new Set([
  'import', 'from', 'const', 'let', 'function', 'return', 'if', 'else', 'for',
  'while', 'new', 'export', 'default', 'async', 'await', 'type', 'interface',
  'class', 'extends', 'true', 'false', 'null', 'undefined', 'void',
])

const PATTERN =
  /(\/\/[^\n]*)|('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|`(?:[^`\\]|\\.)*`)|(<\/?[A-Za-z][\w.]*)|([A-Za-z_$][\w$]*)|(\d+(?:\.\d+)?)/g

export function highlightLine(line: string): Token[] {
  const tokens: Token[] = []
  let last = 0
  let match: RegExpExecArray | null
  PATTERN.lastIndex = 0
  while ((match = PATTERN.exec(line))) {
    if (match.index > last) tokens.push({ text: line.slice(last, match.index), kind: 'plain' })
    const [text] = match
    if (match[1]) tokens.push({ text, kind: 'com' })
    else if (match[2]) tokens.push({ text, kind: 'str' })
    else if (match[3]) tokens.push({ text, kind: 'tag' })
    else if (match[4]) {
      const before = line.slice(0, match.index)
      const after = line.slice(match.index + text.length)
      const kind: TokenKind = KEYWORDS.has(text)
        ? 'key'
        : after.startsWith('(')
          ? 'fn'
          : before.endsWith('.') || before.endsWith('<')
            ? 'attr'
            : 'plain'
      tokens.push({ text, kind })
    } else tokens.push({ text, kind: 'num' })
    last = match.index + text.length
  }
  if (last < line.length) tokens.push({ text: line.slice(last), kind: 'plain' })
  return tokens
}

export function highlight(source: string): Token[][] {
  return source.split('\n').map(highlightLine)
}

const SHELL_PATTERN =
  /(^\s*[#$]\s)|(#[^\n]*)|('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*")|(--?[A-Za-z][\w-]*)|(\b(?:npx|npm|cargo|node|cd|git|export|echo|curl|rustup)\b)/g

export function highlightShellLine(line: string): Token[] {
  const tokens: Token[] = []
  let last = 0
  let match: RegExpExecArray | null
  SHELL_PATTERN.lastIndex = 0
  while ((match = SHELL_PATTERN.exec(line))) {
    if (match.index > last) tokens.push({ text: line.slice(last, match.index), kind: 'plain' })
    const [text] = match
    if (match[1]) tokens.push({ text, kind: 'punct' })
    else if (match[2]) tokens.push({ text, kind: 'com' })
    else if (match[3]) tokens.push({ text, kind: 'str' })
    else if (match[4]) tokens.push({ text, kind: 'attr' })
    else tokens.push({ text, kind: 'key' })
    last = match.index + text.length
  }
  if (last < line.length) tokens.push({ text: line.slice(last), kind: 'plain' })
  return tokens
}

/** Pick a tokenizer from a fence language; unknown languages stay plain. */
export function highlightCode(source: string, language: string): Token[][] {
  const lang = language.toLowerCase()
  const lines = source.split('\n')
  if (['ts', 'tsx', 'js', 'jsx', 'javascript', 'typescript'].includes(lang)) {
    return lines.map(highlightLine)
  }
  if (['sh', 'bash', 'shell', 'console'].includes(lang)) {
    return lines.map(highlightShellLine)
  }
  return lines.map((line) => [{ text: line, kind: 'plain' as TokenKind }])
}
