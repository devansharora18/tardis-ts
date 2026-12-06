import { EditorUI, type EditorBackend } from './ui'
import {
  createDir,
  createFile,
  deletePath,
  listWorkspace,
  readText,
  renamePath,
  writeText,
} from './workspace.mjs'

const PROCESS = (globalThis as { process?: { cwd?: () => string; env?: Record<string, string> } }).process
const ROOT = PROCESS?.env?.TARDIS_EDITOR_ROOT || `${PROCESS?.cwd?.() ?? '.'}/examples/editor/workspace`
const TREE = listWorkspace(ROOT)
const START = ['src/app.tsx', 'src/window.rs'].filter((name) => TREE.some((entry) => !entry.dir && entry.path === name))
const FIRST = TREE.find((entry) => !entry.dir)?.path ?? ''
const INITIAL = START.length > 0 ? START : FIRST ? [FIRST] : []

const backend: EditorBackend = {
  tree: TREE,
  initialOpen: INITIAL,
  workspaceName: ROOT.split('/').filter(Boolean).pop()?.toUpperCase() ?? 'WORKSPACE',
  read: (name) => readText(ROOT, name),
  write: (name, text) => writeText(ROOT, name, text),
  createFile: (name) => createFile(ROOT, name),
  createDir: (name) => createDir(ROOT, name),
  rename: (from, to) => renamePath(ROOT, from, to),
  remove: (name) => deletePath(ROOT, name),
  list: () => listWorkspace(ROOT),
}

export default function App() {
  return <EditorUI backend={backend} startEditing={PROCESS?.env?.TARDIS_EDITOR_EDIT === '1'} />
}
