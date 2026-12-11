// Regenerate the component prop tables from the props interfaces.
// Curated Default and Meaning cells are kept; missing props are added.
// Run: node --experimental-strip-types scripts/docs/gen-components.ts
import fs from 'node:fs'
import path from 'node:path'
import ts from 'typescript'

const root = path.resolve('.')
const componentsDir = path.join(root, 'site/docs/content/reference/components')
const sceneFile = path.join(root, 'src/scene/index.ts')

const options: ts.CompilerOptions = {
  target: ts.ScriptTarget.ES2020,
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  jsx: ts.JsxEmit.Preserve,
  strict: true,
  skipLibCheck: true,
  esModuleInterop: true,
  baseUrl: root,
}
const program = ts.createProgram([sceneFile], options)
const checker = program.getTypeChecker()
const scene = program.getSourceFile(sceneFile)
const sceneSymbol = scene ? checker.getSymbolAtLocation(scene) : undefined
const exportsByName = new Map<string, ts.Symbol>()
if (sceneSymbol) {
  for (const exp of checker.getExportsOfModule(sceneSymbol)) {
    exportsByName.set(exp.name, exp.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(exp) : exp)
  }
}

interface CuratedRow {
  def: string
  meaning: string
}

function curatedRows(section: string): Map<string, CuratedRow> {
  const rows = new Map<string, CuratedRow>()
  for (const line of section.split('\n')) {
    if (!line.trim().startsWith('|')) continue
    const cells = line
      .split(/(?<!\\)\|/)
      .slice(1, -1)
      .map((cell) => cell.trim())
    if (cells.length < 4 || cells[0] === 'Name' || /^-+$/.test(cells[0]!)) continue
    const names = [...cells[0]!.matchAll(/`([^`]+)`/g)].map((match) => match[1]!)
    if (names.length === 0) continue
    for (const name of names) {
      rows.set(name, { def: cells[2]!, meaning: cells[3]! })
    }
  }
  return rows
}

// Read `read(props.name, literal)` defaults from the component body. Skip
// expressions with calls or operators; the curated table covers those.
function defaultsOf(decl: ts.FunctionDeclaration): Map<string, string> {
  const out = new Map<string, string>()
  if (!decl.body) return out
  const visit = (node: ts.Node): void => {
    if (
      ts.isCallExpression(node) &&
      ts.isIdentifier(node.expression) &&
      node.expression.text === 'read' &&
      node.arguments.length >= 2
    ) {
      const first = node.arguments[0]!
      if (
        ts.isPropertyAccessExpression(first) &&
        ts.isIdentifier(first.expression) &&
        first.expression.text === 'props'
      ) {
        const text = node.arguments[1]!.getText()
        if (/^(?:'[^']*'|"[^"]*"|`[^`]*`|-?\d+(?:\.\d+)?|true|false|null|undefined|[A-Za-z_$][\w$]*(?:\.[\w$]+)*)$/.test(text)) {
          if (!out.has(first.name.text)) out.set(first.name.text, text)
        }
      }
    }
    ts.forEachChild(node, visit)
  }
  visit(decl.body)
  return out
}

function cell(text: string): string {
  return text.replace(/\|/g, '\\|').replace(/\n/g, ' ').trim()
}

function table(type: ts.Type, at: ts.Node, defaults: Map<string, string>, curated: Map<string, CuratedRow>): string {
  const rows = type.getProperties().map((prop) => {
    const propDecl = prop.declarations?.[0]
    const propAt = propDecl ?? at
    const name = prop.getName()
    const optional = (prop.flags & ts.SymbolFlags.Optional) !== 0
    const rawType = checker.typeToString(
      checker.getTypeOfSymbolAtLocation(prop, propAt),
      propAt,
      ts.TypeFormatFlags.NoTruncation
    )
    const propType = optional ? rawType.replace(/ \| undefined$/, '') : rawType
    const existing = curated.get(name)
    const fallbackDefault = defaults.get(name) ?? ''
    const def = existing?.def && existing.def !== '—' ? existing.def : fallbackDefault ? `\`${fallbackDefault}\`` : '—'
    const meaning =
      existing?.meaning && existing.meaning !== '—'
        ? existing.meaning
        : ts.displayPartsToString(prop.getDocumentationComment(checker)).replace(/\s+/g, ' ').trim() || '—'
    return `| \`${name}\`${optional ? '?' : ''} | \`${cell(propType)}\` | ${def} | ${cell(meaning)} |`
  })
  return ['| Name | Type | Default | Meaning |', '|---|---|---|---|', ...rows].join('\n')
}

let updated = 0
for (const file of fs.readdirSync(componentsDir).filter((name) => name.endsWith('.md')).sort()) {
  const pagePath = path.join(componentsDir, file)
  const name = file.replace(/\.md$/, '')
  const symbol = exportsByName.get(name)
  const decl = symbol?.declarations?.find(ts.isFunctionDeclaration)
  const param = decl?.parameters[0]
  if (!decl || !param) {
    console.error(`gen-components: no props for ${name}`)
    process.exitCode = 1
    continue
  }
  const page = fs.readFileSync(pagePath, 'utf8')
  const heading = '## Parameters'
  const start = page.indexOf(heading)
  if (start < 0) {
    console.error(`gen-components: ${name} has no ${heading}`)
    process.exitCode = 1
    continue
  }
  const after = page.indexOf('\n## ', start + heading.length)
  const end = after < 0 ? page.length : after + 1
  const section = page.slice(start, end)
  const curated = curatedRows(section)
  const defaults = defaultsOf(decl)
  const type = checker.getTypeAtLocation(param)
  const replacement = `${heading}\n\n${table(type, param, defaults, curated)}\n\n`
  const next = page.slice(0, start) + replacement + page.slice(end)
  if (next !== page) {
    fs.writeFileSync(pagePath, next)
    updated += 1
  }
}
console.log(`components: ${updated} prop tables regenerated`)
