// Generate reference/api pages from the public entry points.
// Hand-written sections live in reference/api/_notes/<export>.md and are merged.
// Run: node --experimental-strip-types scripts/docs/gen-api.ts
import fs from 'node:fs'
import path from 'node:path'
import ts from 'typescript'

const root = path.resolve('.')
const content = path.join(root, 'site/docs/content/reference/api')
const notesDir = path.join(content, '_notes')
const version = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).version as string

// Specific entries claim their exports first; the root entry only re-exports scene.
const entries = [
  ['@devansharora18/tardis-ts/scene', 'src/scene/index.ts', 'API: scene'],
  ['@devansharora18/tardis-ts/web', 'src/web/index.ts', 'API: web'],
  ['@devansharora18/tardis-ts/ssr', 'src/ssr/index.ts', 'API: ssr'],
  ['@devansharora18/tardis-ts/compiler', 'src/compiler/index.ts', 'API: compiler'],
  ['@devansharora18/tardis-ts', 'src/index.ts', 'API: scene'],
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

interface MemberRow {
  name: string
  type: string
  optional: boolean
  readonly: boolean
  note: string
}

interface ParamRow {
  name: string
  type: string
  optional: boolean
  rest: boolean
  def: string
  note: string
}

interface ExportInfo {
  name: string
  pkg: string
  group: string
  signature: string
  kind: string
  source: string
  description: string
  members: MemberRow[]
  params: ParamRow[]
  returns: string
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
  if (ts.isInterfaceDeclaration(decl) || ts.isClassDeclaration(decl)) {
    const keyword = ts.isInterfaceDeclaration(decl) ? 'interface' : 'class'
    const name = decl.name?.getText() ?? symbol.getName()
    const params = decl.typeParameters
      ? `<${decl.typeParameters.map((param) => param.getText()).join(', ')}>`
      : ''
    const heritage = decl.heritageClauses?.length
      ? ` ${decl.heritageClauses.map((clause) => clause.getText()).join(' ')}`
      : ''
    return `${keyword} ${name}${params}${heritage}`
  }
  if (ts.isTypeAliasDeclaration(decl)) return decl.getText().trim()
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

function docText(symbol: ts.Symbol): string {
  const text = ts
    .displayPartsToString(symbol.getDocumentationComment(checker))
    .replace(/\s+/g, ' ')
    .trim()
  if (!text) return ''
  // Older JSDoc stubs restate the export kind. Treat them as empty.
  if (/^(function|interface|type|const|class|value)\s+exported from\b/i.test(text)) return ''
  return text
}

function descriptionOf(symbol: ts.Symbol): string {
  const text = docText(symbol)
  if (!text) return ''
  const sentence = /^(.+?\.)(?:\s|$)/.exec(text)
  return sentence?.[1] ?? text
}

function isReadonly(decl: ts.Declaration | undefined): boolean {
  if (!decl || !ts.canHaveModifiers(decl)) return false
  return (ts.getModifiers(decl) ?? []).some((modifier) => modifier.kind === ts.SyntaxKind.ReadonlyKeyword)
}

function membersOf(decl: ts.Declaration): MemberRow[] {
  const type = checker.getTypeAtLocation(decl)
  // Primitive and union aliases resolve to built-ins (String, Number); they have
  // no members of their own. Only object types get a member table.
  if ((type.flags & ts.TypeFlags.Object) === 0) return []
  return type
    .getProperties()
    .filter((prop) => !prop.getName().startsWith('__tardis'))
    .map((prop) => {
      const propDecl = prop.declarations?.[0]
      const at = propDecl ?? decl
      return {
        name: prop.getName(),
        type: checker.typeToString(
          checker.getTypeOfSymbolAtLocation(prop, at),
          at,
          ts.TypeFormatFlags.NoTruncation
        ),
        optional: (prop.flags & ts.SymbolFlags.Optional) !== 0,
        readonly: isReadonly(propDecl),
        note: docText(prop),
      }
    })
}

function paramNote(param: ts.Symbol, declaration: ts.ParameterDeclaration | undefined): string {
  const own = docText(param)
  if (own) return own
  if (!declaration) return ''
  for (const tag of ts.getJSDocParameterTags(declaration)) {
    const name = tag.name && ts.isIdentifier(tag.name) ? tag.name.text : ''
    if (name !== param.getName() || !tag.comment) continue
    return (typeof tag.comment === 'string'
      ? tag.comment
      : tag.comment.map((part) => part.text).join('')
    ).trim()
  }
  return ''
}

function paramsOf(symbol: ts.Symbol, decl: ts.Declaration): { params: ParamRow[]; returns: string } {
  const type = checker.getTypeOfSymbolAtLocation(symbol, decl)
  const call = type.getCallSignatures()[0]
  if (!call) return { params: [], returns: '' }
  const params = call.getParameters().map((param) => {
    const paramDecl = param.valueDeclaration
    const at = paramDecl ?? decl
    const declaration = paramDecl && ts.isParameter(paramDecl) ? paramDecl : undefined
    const paramType = checker.typeToString(
      checker.getTypeOfSymbolAtLocation(param, at),
      at,
      ts.TypeFormatFlags.NoTruncation
    )
    return {
      name: param.getName(),
      type: paramType,
      optional: (param.flags & ts.SymbolFlags.Optional) !== 0 || Boolean(declaration?.initializer),
      rest: Boolean(declaration?.dotDotDotToken),
      def: declaration?.initializer?.getText() ?? '',
      note: paramNote(param, declaration),
    }
  })
  return {
    params,
    returns: checker.typeToString(call.getReturnType(), decl, ts.TypeFormatFlags.NoTruncation),
  }
}

for (const [pkg, file, group] of entries) {
  const source = program.getSourceFile(path.join(root, file))
  if (!source) continue
  const moduleSymbol = checker.getSymbolAtLocation(source)
  if (!moduleSymbol) continue
  for (const exp of checker.getExportsOfModule(moduleSymbol)) {
    if (found.has(exp.name)) continue
    const symbol = exp.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(exp) : exp
    const decl = symbol.declarations?.[0]
    if (!decl) continue
    const kind = kindOf(decl)
    const { params, returns } = kind === 'function' ? paramsOf(symbol, decl) : { params: [], returns: '' }
    found.set(exp.name, {
      name: exp.name,
      pkg,
      group,
      signature: signatureOf(symbol, decl),
      kind,
      source: path.relative(root, decl.getSourceFile().fileName).split(path.sep).join('/'),
      description: descriptionOf(symbol),
      members: kind === 'interface' || kind === 'type' ? membersOf(decl) : [],
      params,
      returns,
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
  return `\`${name}\` is exported from \`${info.pkg}\`.`
}

function sectionOf(notes: string, title: string): string {
  const lines = notes.split('\n')
  const start = lines.findIndex((line) => line.trim() === `## ${title}`)
  if (start < 0) return ''
  const body: string[] = []
  for (const line of lines.slice(start + 1)) {
    if (/^## /.test(line)) break
    body.push(line)
  }
  return body.join('\n').trim()
}

function cell(text: string): string {
  return text.replace(/\|/g, '\\|').replace(/\n/g, ' ').trim()
}

function memberTable(members: MemberRow[]): string {
  if (members.length === 0) return 'This type has no members.'
  const rows = members.map((member) => {
    const name = `\`${member.name}\`${member.optional ? '?' : ''}`
    const flags = member.readonly ? ' `readonly`' : ''
    return `| ${name} | \`${cell(member.type)}\`${flags} | ${cell(member.note) || '—'} |`
  })
  return ['| Member | Type | Meaning |', '|---|---|---|', ...rows].join('\n')
}

function paramTable(params: ParamRow[]): string {
  if (params.length === 0) return 'This function takes no parameters.'
  const rows = params.map((param) => {
    const name = `\`${param.rest ? '...' : ''}${param.name}\`${param.optional ? '?' : ''}`
    return `| ${name} | \`${cell(param.type)}\` | ${param.def ? `\`${cell(param.def)}\`` : '—'} | ${cell(param.note) || '—'} |`
  })
  return ['| Name | Type | Default | Meaning |', '|---|---|---|---|', ...rows].join('\n')
}

function defaultSeeAlso(name: string, info: ExportInfo): string {
  const component = fs.existsSync(
    path.join(root, 'site/docs/content/reference/components', `${name}.md`)
  )
    ? `- [${name} component guide](../components/${name}.md)`
    : ''
  return [component, '- [API index](index.md)', '- [Mental model](../../concepts/mental-model.md)']
    .filter(Boolean)
    .join('\n')
}

fs.mkdirSync(content, { recursive: true })
fs.mkdirSync(notesDir, { recursive: true })

const names = [...found.keys()].sort((a, b) => a.localeCompare(b))
for (const name of names) {
  const info = found.get(name)!
  const notes = readNotes(name)
  const purpose = purposeOf(name, info, notes)
  const example = sectionOf(notes, 'Example')
  const behaviour = sectionOf(notes, 'Behaviour')
  const nativeWeb = sectionOf(notes, 'Native vs web')
  const mistakes = sectionOf(notes, 'Mistakes')
  const seeAlso = sectionOf(notes, 'See also') || defaultSeeAlso(name, info)

  const lines = [
    '---',
    `title: ${name}`,
    `description: ${purpose.replace(/\n/g, ' ')}`,
    `group: ${info.group}`,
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
  ]

  if (info.kind === 'function') {
    lines.push('## Parameters', '', paramTable(info.params), '')
    lines.push('## Returns', '', info.returns ? `\`${info.returns}\`` : 'No return value.', '')
  } else {
    lines.push('## Members', '', memberTable(info.members), '')
  }

  if (example) lines.push('## Example', '', example, '')
  if (behaviour) lines.push('## Behaviour', '', behaviour, '')
  if (nativeWeb) lines.push('## Native vs web', '', nativeWeb, '')
  if (mistakes) lines.push('## Mistakes', '', mistakes, '')

  lines.push(
    '## See also',
    '',
    seeAlso,
    '',
    `Source: \`${info.source}\`. Package: \`${info.pkg}\`.`
  )

  fs.writeFileSync(path.join(content, `${name}.md`), lines.join('\n') + '\n')
}

const counts = new Map<string, number>()
for (const info of found.values()) counts.set(info.group, (counts.get(info.group) ?? 0) + 1)
const index = [
  '---',
  'title: API reference',
  `description: Every export from the public entry points at ${version}.`,
  'group: API',
  'order: 0',
  '---',
  '',
  '# API reference',
  '',
  `Generated from the TypeScript declarations at \`${version}\`.`,
  'Members, parameters, defaults, and return types come from the type checker.',
  'Examples appear only where a hand-written note provides one.',
  '',
  '## Entry points',
  '',
  '| Entry point | Exports | Use it for |',
  '|---|---|---|',
  `| \`@devansharora18/tardis-ts/scene\` | ${counts.get('API: scene') ?? 0} | Components, signals, forms, routing, resources, hosts |`,
  `| \`@devansharora18/tardis-ts/web\` | ${counts.get('API: web') ?? 0} | Browser host, CSS mapping |`,
  `| \`@devansharora18/tardis-ts/ssr\` | ${counts.get('API: ssr') ?? 0} | Server rendering and hydration |`,
  `| \`@devansharora18/tardis-ts/compiler\` | ${counts.get('API: compiler') ?? 0} | TSX transform and app bundling |`,
  '',
  'The root entry `@devansharora18/tardis-ts` re-exports the scene entry.',
  '',
  '## Generated pages',
  '',
  `- ${counts.get('API: scene') ?? 0} scene symbols`,
  `- ${counts.get('API: web') ?? 0} web symbols`,
  `- ${counts.get('API: ssr') ?? 0} SSR symbols`,
  `- ${counts.get('API: compiler') ?? 0} compiler symbols`,
  '',
  'Every page lists its members or parameters. Behaviour notes are optional; when a',
  'page has no note, the declarations and the guides are the contract.',
  '',
  'See the [style reference](../styles.md) for the style keys both hosts map.',
].join('\n')
fs.writeFileSync(path.join(content, 'index.md'), index + '\n')

console.log(`generated ${names.length} API pages in site/docs/content/reference/api`)
