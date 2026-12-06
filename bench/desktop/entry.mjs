import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './app.mjs'

createRoot(document.getElementById('root')).render(React.createElement(App))

requestAnimationFrame(() => {
  requestAnimationFrame(() => {
    document.documentElement.dataset.ready = 'true'
    const tauri = globalThis.__TAURI__
    if (tauri?.core?.invoke) tauri.core.invoke('ready').catch((error) => console.error(error))
  })
})
