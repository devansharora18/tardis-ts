// Screen: composes the shell and the parts. Nothing here holds state.
import '@devansharora18/tardis-ts/web'
import { dynamic, jsx, render, type SceneNode } from '@devansharora18/tardis-ts/scene'
import { accents, DesktopApp, office } from '../../examples/shared/office'
import { CounterCard } from './counter-card'
import { HistoryList } from './history-list'
import { status } from './state'

const ACCENT = accents.outlook

export function App(): SceneNode {
  return jsx(DesktopApp, {
    app: 'Tardis Starter',
    initial: 'S',
    file: 'counter.tsx',
    accent: ACCENT,
    statusLeft: jsx(
      'span',
      { style: { color: '#ffffff', fontSize: 10.5 } },
      dynamic(() => status())
    ),
    statusCenter: jsx(
      'span',
      { style: { color: '#ffffff', fontSize: 10.5 } },
      'state.ts / parts.tsx / app.tsx'
    ),
    statusRight: jsx(
      'span',
      { style: { color: '#ffffff', fontSize: 10.5 } },
      'One signal, three files'
    ),
    children: [
      jsx(
        'div',
        {
          style: {
            flexGrow: 1,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 18,
            padding: 24,
            backgroundColor: office.chromeAlt,
          },
        },
        jsx(CounterCard, {}),
        jsx(HistoryList, {})
      ),
    ],
  })
}

render(() => jsx(App))
