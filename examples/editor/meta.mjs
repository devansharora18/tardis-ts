const TEXT = {
  tsx: ['TypeScript React', 'TS', '#3178c6'],
  ts: ['TypeScript', 'TS', '#3178c6'],
  jsx: ['JavaScript React', 'JS', '#f1e05a'],
  js: ['JavaScript', 'JS', '#f1e05a'],
  mjs: ['JavaScript', 'JS', '#f1e05a'],
  rs: ['Rust', 'RS', '#dea584'],
  json: ['JSON', '{}', '#f1e05a'],
  md: ['Markdown', 'MD', '#519aba'],
  css: ['CSS', 'CS', '#563d7c'],
  html: ['HTML', '<>', '#e34c26'],
  toml: ['TOML', 'TM', '#9c4221'],
  txt: ['Text', 'TX', '#8a8a8a'],
}

function extension(file) {
  const slash = file.lastIndexOf('/')
  const dot = file.lastIndexOf('.')
  return dot > slash ? file.slice(dot + 1).toLowerCase() : ''
}

export function isTextPath(file) {
  return Boolean(TEXT[extension(file)])
}

export function metaFor(file) {
  const ext = extension(file)
  const [language, icon, tone] = TEXT[ext] ?? ['Text', 'TX', '#8a8a8a']
  return { language, icon, tone }
}

export { TEXT }
