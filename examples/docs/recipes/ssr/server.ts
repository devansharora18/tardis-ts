import { renderDocument, renderToString } from '@devansharora18/tardis-ts/ssr'
import { Screen } from './screen'

const body = renderToString(Screen)
const html = renderDocument(body, { title: 'SSR', script: '/app.js' })
console.log(html)
