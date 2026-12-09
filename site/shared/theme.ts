import { createSignal } from '@devansharora18/tardis-ts/scene'

const stored =
  typeof localStorage === 'undefined' ? null : localStorage.getItem('tardis-theme')

const [light, setLight] = createSignal(stored === 'light')

export { light }

export function toggleTheme(): void {
  const next = !light()
  setLight(next)
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem('tardis-theme', next ? 'light' : 'dark')
  }
}
