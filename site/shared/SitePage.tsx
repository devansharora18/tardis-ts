import { SiteFooter } from './SiteFooter'
import { SiteHeader } from './SiteHeader'
import { light } from './theme'

export function SitePage(props: { base: string; children?: unknown }) {
  return (
    <main className={`page${light() ? ' light' : ''}`}>
      <SiteHeader base={props.base} />
      <div className="shell">{props.children}</div>
      <SiteFooter base={props.base} />
    </main>
  )
}
