// Generate reference/api pages from the public entry points.
// Hand-written sections live in reference/api/_notes/<export>.md and are merged.
// Run: node --experimental-strip-types scripts/docs/gen-api.ts
import fs from 'node:fs'
import path from 'node:path'
import ts from 'typescript'

const root = path.resolve('.')
const content = path.join(root, 'site/docs/content/reference/api')
const notesDir = path.join(content, '_notes')
const entries = [
  ['@devansharora18/tardis-ts', 'src/index.ts'],
  ['@devansharora18/tardis-ts/scene', 'src/scene/index.ts'],
  ['@devansharora18/tardis-ts/web', 'src/web/index.ts'],
  ['@devansharora18/tardis-ts/ssr', 'src/ssr/index.ts'],
  ['@devansharora18/tardis-ts/compiler', 'src/compiler/index.ts'],
] as const

const options: ts.CompilerOptions = {
  target: ts.ScriptTarget.ES2020,
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  jsx: ts.JsxEmit.Preserve,
  strict: true,
  skipLibCheck: true,
  esModuleInterop: true,
  baseUrl: root,
  paths: {
    '@devansharora18/tardis-ts/scene': ['src/scene/index.ts'],
    '@devansharora18/tardis-ts/web': ['src/web/index.ts'],
    '@devansharora18/tardis-ts/ssr': ['src/ssr/index.ts'],
    '@devansharora18/tardis-ts/compiler': ['src/compiler/index.ts'],
  },
}

const program = ts.createProgram(entries.map(([, file]) => path.join(root, file)), options)
const checker = program.getTypeChecker()

interface ExportInfo {
  name: string
  pkg: string
  signature: string
  kind: string
  source: string
  description: string
}

const found = new Map<string, ExportInfo>()

function kindOf(decl: ts.Declaration | undefined): string {
  if (!decl) return 'value'
  if (ts.isFunctionDeclaration(decl)) return 'function'
  if (ts.isInterfaceDeclaration(decl)) return 'interface'
  if (ts.isTypeAliasDeclaration(decl)) return 'type'
  if (ts.isClassDeclaration(decl)) return 'class'
  if (ts.isVariableStatement(decl) || ts.isVariableDeclaration(decl)) return 'const'
  if (ts.isModuleDeclaration(decl)) return 'module'
  return 'value'
}

function signatureOf(symbol: ts.Symbol, decl: ts.Declaration): string {
  if (ts.isFunctionDeclaration(decl)) {
    const type = checker.getTypeOfSymbolAtLocation(symbol, decl)
    const call = type.getCallSignatures()[0]
    if (call) {
      const parameters = checker.signatureToString(
        call,
        decl,
        ts.TypeFormatFlags.NoTruncation | ts.TypeFormatFlags.WriteTypeArgumentsOfSignature
      )
      return `function ${symbol.getName()}${parameters}`
    }
  }
  if (ts.isInterfaceDeclaration(decl)) {
    return `interface ${symbol.getName()}`
  }
  if (ts.isTypeAliasDeclaration(decl)) {
    return `type ${symbol.getName()} = ${checker.typeToString(
      checker.getTypeAtLocation(decl.type),
      decl,
      ts.TypeFormatFlags.NoTruncation
    )}`
  }
  if (ts.isClassDeclaration(decl)) {
    return `class ${symbol.getName()}`
  }
  if (ts.isVariableDeclaration(decl)) {
    return `const ${symbol.getName()}: ${checker.typeToString(
      checker.getTypeAtLocation(decl),
      decl,
      ts.TypeFormatFlags.NoTruncation
    )}`
  }
  if (ts.isVariableStatement(decl)) return decl.getText().replace(/\s+/g, ' ')
  return checker.typeToString(
    checker.getTypeOfSymbolAtLocation(symbol, decl),
    decl,
    ts.TypeFormatFlags.NoTruncation
  )
}

function descriptionOf(symbol: ts.Symbol): string {
  const text = ts
    .displayPartsToString(symbol.getDocumentationComment(checker))
    .replace(/\s+/g, ' ')
    .trim()
  if (!text) return ''
  const sentence = /^(.+?\.)(?:\s|$)/.exec(text)
  return sentence?.[1] ?? text
}

for (const [pkg, file] of entries) {
  const source = program.getSourceFile(path.join(root, file))
  if (!source) continue
  const moduleSymbol = checker.getSymbolAtLocation(source)
  if (!moduleSymbol) continue
  for (const exp of checker.getExportsOfModule(moduleSymbol)) {
    const symbol = exp.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(exp) : exp
    if (found.has(exp.name)) continue
    const decl = symbol.declarations?.[0]
    if (!decl) continue
    found.set(exp.name, {
      name: exp.name,
      pkg,
      signature: signatureOf(symbol, decl),
      kind: kindOf(decl),
      source: path.relative(root, decl.getSourceFile().fileName).split(path.sep).join('/'),
      description: descriptionOf(symbol),
    })
  }
}

function readNotes(name: string): string {
  const file = path.join(notesDir, `${name}.md`)
  return fs.existsSync(file) ? fs.readFileSync(file, 'utf8').trim() : ''
}

function purposeOf(name: string, info: ExportInfo, notes: string): string {
  const explicit = /^Purpose:\s*(.+)$/m.exec(notes)
  if (explicit?.[1]) return explicit[1].trim()
  if (info.description) return info.description
  return `${info.kind} exported from \`${info.pkg}\`.`
}

function sectionOf(notes: string, title: string): string {
  const pattern = new RegExp(`^## ${title}\\s*$([\\s\\S]*?)(?=^## |\\s*$)`, 'm')
  const match = pattern.exec(notes)
  return match?.[1]?.trim() ?? ''
}

function defaultExample(info: ExportInfo): string {
  if (info.kind === 'interface' || info.kind === 'type') {
    return '```ts\n// fragment\n// See the guide that uses this type.\n```'
  }
  if (info.kind === 'const') {
    return '```ts\n// fragment\n// See the guide that uses this constant.\n```'
  }
  return [
    '```ts',
    '// fragment',
    `import { ${info.name} } from '${info.pkg}'`,
    '',
    `// See the guide that uses ${info.name}.`,
    '```',
  ].join('\n')
}

function parameterTable(info: ExportInfo): string {
  if (info.kind !== 'function') return 'This export is not a function.'
  const match = /^function\s+[^(]+\((.*)\)/s.exec(info.signature)
  if (!match?.[1]?.trim()) return 'No parameters.'
  const params = match[1].split(/,\s*/).filter(Boolean)
  const rows = params.map((param) => {
    const [name, ...rest] = param.split(':')
    const type = rest.join(':').trim() || 'unknown'
    return `| \`${name.trim()}\` | \`${type}\` | — | — |`
  })
  return ['| Name | Type | Default | Meaning |', '|---|---|---|---|', ...rows].join('\n')
}

function noteOr(notes: string, title: string, fallback: string): string {
  const section = sectionOf(notes, title)
  return section || fallback
}

fs.mkdirSync(content, { recursive: true })
fs.mkdirSync(notesDir, { recursive: true })

const names = [...found.keys()].sort((a, b) => a.localeCompare(b))
for (const name of names) {
  const info = found.get(name)!
  const notes = readNotes(name)
  const purpose = purposeOf(name, info, notes)
  const example = noteOr(notes, 'Example', defaultExample(info))
  const behaviour = noteOr(notes, 'Behaviour', 'The symbol follows the behaviour in its source and tests.')
  const nativeWeb = sectionOf(notes, 'Native vs web')
  const mistakes = noteOr(notes, 'Mistakes', 'None specific beyond the rules in the mental model.')
  const componentGuide = fs.existsSync(path.join(root, 'site/docs/content/reference/components', `${name}.md`))
    ? `- [${name} component guide](../components/${name}.md)`
    : ''
  const seeAlso = noteOr(
    notes,
    'See also',
    [componentGuide, '- [Mental model](../../concepts/mental-model.md)'].filter(Boolean).join('\n')
  )

  const lines = [
    '---',
    `title: ${name}`,
    `description: ${purpose.replace(/\n/g, ' ')}`,
    'group: Reference',
    'order: 10',
    '---',
    '',
    `# ${name}`,
    '',
    purpose,
    '',
    '## Signature',
    '',
    '```ts',
    info.signature,
    '```',
    '',
    '## Parameters',
    '',
    parameterTable(info),
    '',
    '## Returns',
    '',
    info.kind === 'function'
      ? 'The return type is shown in the signature.'
      : 'This export is a type, interface, class, or constant.',
    '',
    '## Example',
    '',
    example,
    '',
    '## Behaviour',
    '',
    behaviour,
    '',
  ]
  if (nativeWeb) lines.push('## Native vs web', '', nativeWeb, '')
  lines.push(
    '## Mistakes',
    '',
    mistakes,
    '',
    '## See also',
    '',
    seeAlso,
    '',
    `Source: \`${info.source}\`. Package: \`${info.pkg}\`.`
  )

  fs.writeFileSync(path.join(content, `${name}.md`), lines.join('\n') + '\n')
}
console.log(`generated ${names.length} API pages in site/docs/content/reference/api`)
