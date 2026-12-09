// Entry: the screen shell plus the render call. Panels live in parts.tsx and
// all state lives in state.ts.
import '@devansharora18/tardis-ts/web'
import { dynamic, jsx, render } from '@devansharora18/tardis-ts/scene'
import { DesktopApp, office, Toolbar, ToolbarButton } from '../../examples/shared/office'
import { CalculatorCard } from './card'
import { HistoryPanel } from './history'
import {
  ACCENT,
  clearHistory,
  controlKey,
  copyResult,
  history,
  memory,
  setShowHistory,
  showHistory,
  status,
} from './state'

function App() {
  return jsx(DesktopApp, {
    app: 'Tardis Calculator',
    initial: 'C',
    file: 'Standard',
    accent: ACCENT,
    toolbar: jsx(Toolbar, {
      accent: ACCENT,
      children: [
        jsx(ToolbarButton, {
          icon: 'list',
          label: 'History',
          accent: ACCENT,
          active: () => showHistory(),
          onClick: () => setShowHistory((value) => !value),
        }),
        jsx(ToolbarButton, {
          icon: 'copy',
          label: 'Copy result',
          accent: ACCENT,
          onClick: copyResult,
        }),
        jsx(ToolbarButton, {
          icon: 'close',
          label: 'Clear history',
          accent: ACCENT,
          onClick: clearHistory,
        }),
        jsx('div', { style: { flexGrow: 1 } }),
        jsx('span', { style: { fontSize: 10.5, color: office.muted } }, 'Standard'),
      ],
    }),
    statusLeft: jsx(
      'span',
      { style: { color: '#ffffff', fontSize: 10.5 } },
      dynamic(() => status())
    ),
    statusCenter: jsx(
      'span',
      { style: { color: '#ffffff', fontSize: 10.5 } },
      dynamic(() => `${history().length} calculations`)
    ),
    statusRight: jsx(
      'span',
      { style: { color: '#ffffff', fontSize: 10.5 } },
      dynamic(() => (memory() === null ? 'No memory' : `M ${memory()}`))
    ),
    children: [
      jsx(
        'div',
        {
          tabIndex: 0,
          onKeyDown: controlKey(),
          style: {
            flexGrow: 1,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 16,
            padding: 18,
            backgroundColor: '#e6e6e6',
            minHeight: 0,
          },
        },
        jsx(CalculatorCard, {}),
        dynamic(() => (showHistory() ? jsx(HistoryPanel, {}) : null))
      ),
    ],
  })
}

render(() => jsx(App))
