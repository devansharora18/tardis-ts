import React from 'react'
import { createRoot } from 'react-dom/client'
import EditorUI from '../ui'

const api = window.tardisWorkspace
if (!api) throw new Error('workspace bridge is missing')
const tree = api.list()
const preferred = ['src/app.tsx', 'src/window.rs'].filter((name) => tree.some((entry) => !entry.dir && entry.path === name))
const first = tree.find((entry) => !entry.dir)?.path
const backend = {
  tree,
  initialOpen: preferred.length > 0 ? preferred : first ? [first] : [],
  workspaceName: api.workspaceName,
  read: api.read,
  write: api.write,
  createFile: api.createFile,
  createDir: api.createDir,
  rename: api.rename,
  remove: api.remove,
  list: api.list,
}
const editing = new URLSearchParams(location.search).get('edit') === '1'
createRoot(document.getElementById('root')).render(React.createElement(EditorUI, { backend, startEditing: editing }))
requestAnimationFrame(() => {
  requestAnimationFrame(() => {
    window.__editorReady = true
  })
})
