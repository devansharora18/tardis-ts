import { type SceneNode } from '@devansharora18/tardis-ts/scene'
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
  if (tabName === 'file') return <FileRibbon />
  if (tabName === 'insert') return <InsertRibbon />
  if (tabName === 'formulas') return <FormulasRibbon />
  if (tabName === 'data') return <DataRibbon />
  if (tabName === 'view') return <ViewRibbon />
  return <HomeRibbon />
}
export function SheetPage(): SceneNode {
  return (
    <OfficeApp
      app="Tardis Sheet"
      initial="S"
      file="Q4 Budget.xlsx"
      accent={ACCENT}
      fill
      height={() => viewport.height()}
      tabs={['File', 'Home', 'Insert', 'Formulas', 'Data', 'View']}
      activeTab={() => tab()}
      onTab={(name) => setTab(name)}
      onKeyDown={(event) => onAppKey(event)}
      renderRibbon={(name) => renderRibbon(name)}
      statusLeft={
        <span id="sheet-status" style={{ color: '#ffffff', fontSize: 10.5 }}>
          {status()}
        </span>
      }
      statusCenter={
        <span id="sheet-stats" style={{ color: '#ffffff', fontSize: 10.5 }}>
          {statsText()}
        </span>
      }
      statusRight={
        <span id="sheet-count" style={{ color: '#ffffff', fontSize: 10.5 }}>
          {`${sheets().length} sheet${sheets().length === 1 ? '' : 's'}`}
        </span>
      }
    >
      <div style={{ flexGrow: 1, flexDirection: 'column', minHeight: 0 }}>
        {showFormulaBar() ? <FormulaBar /> : null}
        {<Grid />}
        {<SheetTabs />}
      </div>
    </OfficeApp>
  )
}
