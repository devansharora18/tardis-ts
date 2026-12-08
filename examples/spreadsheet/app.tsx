import '@devansharora18/tardis-ts/web'
import { render } from '@devansharora18/tardis-ts/scene'
import { startSheetBench } from './lib/bench'
import { SheetPage } from './pages/sheet/main'

render(<SheetPage />)
startSheetBench()
