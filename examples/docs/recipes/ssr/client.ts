import { hydrate } from '@devansharora18/tardis-ts/ssr'
import { Screen } from './screen'

hydrate(Screen, document.getElementById('app')!)
