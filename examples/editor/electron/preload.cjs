const { contextBridge, ipcRenderer } = require('electron')

const call = (channel, ...args) => {
  const result = ipcRenderer.sendSync(channel, ...args)
  if (result && result.error) throw new Error(result.error)
  return result ? result.value : undefined
}

contextBridge.exposeInMainWorld('tardisWorkspace', {
  workspaceName: call('workspace:info').name,
  list: () => call('workspace:list'),
  read: (name) => call('workspace:read', name),
  write: (name, text) => call('workspace:write', { name, text }),
  createFile: (name) => call('workspace:create-file', name),
  createDir: (name) => call('workspace:create-dir', name),
  rename: (from, to) => call('workspace:rename', { from, to }),
  remove: (name) => call('workspace:remove', name),
})
