import { Apps } from '../../components/Apps'
import { Architecture } from '../../components/Architecture'
import { Benchmarks } from '../../components/Benchmarks'
import { Closing } from '../../components/Closing'
import { Docs } from '../../components/Docs'
import { Hero } from '../../components/Hero'
import { Metrics } from '../../components/Metrics'
import { Quickstart } from '../../components/Quickstart'
import { SiteFooter } from '../../components/SiteFooter'
import { SiteHeader } from '../../components/SiteHeader'

export function LandingPage() {
  return (
    <main className="page">
      <div className="shell">
        <SiteHeader />
        <Hero />
        <Metrics />
        <Apps />
        <Architecture />
        <Benchmarks />
        <Quickstart />
        <Docs />
        <Closing />
        <SiteFooter />
      </div>
    </main>
  )
}
