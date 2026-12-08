import { dynamic, jsx, type SceneNode } from '@devansharora18/tardis-ts/scene'
import { OfficeApp } from '../../../shared/office'
import { FormulaBar } from '../../components/FormulaBar'
import { Grid } from '../../components/Grid'
import { SheetTabs } from '../../components/SheetTabs'
import { DataRibbon } from '../../components/ribbons/DataRibbon'
import { FileRibbon } from '../../components/ribbons/FileRibbon'
import { FormulasRibbon } from '../../components/ribbons/FormulasRibbon'
import { HomeRibbon } from '../../components/ribbons/HomeRibbon'
import { InsertRibbon } from '../../components/ribbons/InsertRibbon'
import { ViewRibbon } from '../../components/ribbons/ViewRibbon'
import { ACCENT } from '../../lib/model'
import {
  onAppKey,
  setTab,
  sheets,
  showFormulaBar,
  statsText,
  status,
  tab,
  viewport,
} from '../../lib/store'

function renderRibbon(tabName: string): SceneNode {
  if (tabName === 'file') return jsx(FileRibbon, {})
  if (tabName === 'insert') return jsx(InsertRibbon, {})
  if (tabName === 'formulas') return jsx(FormulasRibbon, {})
  if (tabName === 'data') return jsx(DataRibbon, {})
  if (tabName === 'view') return jsx(ViewRibbon, {})
  return jsx(HomeRibbon, {})
}

export function SheetPage(): ReturnType<typeof jsx> {
  return jsx(OfficeApp, {
    app: 'Tardis Sheet',
    initial: 'S',
    file: 'Q4 Budget.xlsx',
    accent: ACCENT,
    fill: true,
    height: () => viewport.height(),
    tabs: ['File', 'Home', 'Insert', 'Formulas', 'Data', 'View'],
    activeTab: () => tab(),
    onTab: (name) => setTab(name),
    onKeyDown: onAppKey,
    renderRibbon,
    statusLeft: jsx(
      'span',
      { id: 'sheet-status', style: { color: '#ffffff', fontSize: 10.5 } },
      dynamic(() => status())
    ),
    statusCenter: jsx(
      'span',
      { id: 'sheet-stats', style: { color: '#ffffff', fontSize: 10.5 } },
      dynamic(() => statsText())
    ),
    statusRight: jsx(
      'span',
      { id: 'sheet-count', style: { color: '#ffffff', fontSize: 10.5 } },
      dynamic(() => `${sheets().length} sheet${sheets().length === 1 ? '' : 's'}`)
    ),
    children: [
      jsx(
        'div',
        { style: { flexGrow: 1, flexDirection: 'column', minHeight: 0 } },
        dynamic(() => (showFormulaBar() ? jsx(FormulaBar, {}) : null)),
        dynamic(() => jsx(Grid, {})),
        dynamic(() => jsx(SheetTabs, {}))
      ),
    ],
  })
}
