import { SiteFooter } from '../../../shared/SiteFooter'
import { SiteHeader } from '../../../shared/SiteHeader'
import { light } from '../../../shared/theme'
import { Benchmarks } from '../../components/Benchmarks'
import { Box } from '../../components/Box'
import { BuiltWith } from '../../components/BuiltWith'
import { Closing } from '../../components/Closing'
import { Hero } from '../../components/Hero'
import { Hosts } from '../../components/Hosts'
import { NoVirtualDom } from '../../components/NoVirtualDom'
import { NotDone } from '../../components/NotDone'
import { Tested } from '../../components/Tested'
import { Tooling } from '../../components/Tooling'

export function LandingPage() {
  return (
    <main className={`page${light() ? ' light' : ''}`}>
      <SiteHeader base="./" />
      <div className="shell">
        <Hero />
        <NoVirtualDom />
        <Hosts />
        <BuiltWith />
        <Benchmarks />
        <Box />
        <Tooling />
        <NotDone />
        <Tested />
        <Closing />
      </div>
      <SiteFooter base="./" />
    </main>
  )
}
