import { ScrollView, type SceneNode } from '@devansharora18/tardis-ts/scene'
import { OfficeApp } from '../../../shared/office'
import { BlockEditor } from '../../components/BlockEditor'
import { NavigationPane } from '../../components/NavigationPane'
import { RichEditor } from '../../components/RichEditor'
import { Ruler } from '../../components/Ruler'
import { FileRibbon } from '../../components/ribbons/FileRibbon'
import { HomeRibbon } from '../../components/ribbons/HomeRibbon'
import { InsertRibbon } from '../../components/ribbons/InsertRibbon'
import { LayoutRibbon } from '../../components/ribbons/LayoutRibbon'
import { ReviewRibbon } from '../../components/ribbons/ReviewRibbon'
import { ViewRibbon } from '../../components/ribbons/ViewRibbon'
import { readingMinutes, wordCount } from '../../lib/markdown'
import { ACCENT } from '../../lib/model'
import { pageHeight } from '../../lib/page'
import {
  active,
  activeId,
  currentRibbonHeight,
  measuredPage,
  navCompact,
  navOpen,
  rulerOn,
  setTab,
  status,
  tab,
  viewport,
} from '../../lib/store'
const WEB = typeof document !== 'undefined'
function renderRibbon(tab: string): SceneNode {
  if (tab === 'file') return <FileRibbon />
  if (tab === 'insert') return <InsertRibbon />
  if (tab === 'layout') return <LayoutRibbon />
  if (tab === 'review') return <ReviewRibbon />
  if (tab === 'view') return <ViewRibbon />
  return <HomeRibbon />
}
export function WordPage(): SceneNode {
  const canvasHeight = (): number =>
    Math.max(160, viewport.height() - (86 + currentRibbonHeight() + (rulerOn() ? 24 : 0)))
  return (
    <OfficeApp
      app="Tardis Word"
      initial="W"
      file={() => active().title}
      accent={ACCENT}
      fill
      height={() => viewport.height()}
      tabs={['File', 'Home', 'Insert', 'Layout', 'Review', 'View']}
      activeTab={() => tab()}
      onTab={(name) => setTab(name)}
      renderRibbon={(name) => renderRibbon(name)}
      statusLeft={
        <span id="word-status" style={{ color: '#ffffff', fontSize: 10.5 }}>
          {status()}
        </span>
      }
      statusCenter={
        <span id="word-stats" style={{ color: '#ffffff', fontSize: 10.5 }}>
          {`Page 1 of 1 · ${wordCount(active().content)} words · ${readingMinutes(active().content)} min`}
        </span>
      }
      statusRight={
        <span id="word-locale" style={{ color: '#ffffff', fontSize: 10.5 }}>
          English (United States)
        </span>
      }
    >
      <div style={{ flexGrow: 1, flexDirection: 'row', minHeight: 0 }}>
        {navOpen() ? <NavigationPane full={navCompact()} /> : null}
        {(() => {
          if (navOpen() && navCompact()) return null
          return (
            <div
              style={{
                flexGrow: 1,
                flexDirection: 'column',
                minWidth: 0,
                backgroundColor: '#e6e6e6',
              }}
            >
              {rulerOn() ? (
                <div
                  style={{
                    height: 24,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Ruler />
                </div>
              ) : null}
              <ScrollView
                height={() => canvasHeight()}
                contentHeight={() => (measuredPage() > 0 ? measuredPage() : pageHeight()) + 40}
                showScrollbar
              >
                <div
                  style={{
                    paddingTop: 16,
                    paddingBottom: 28,
                    alignItems: 'center',
                  }}
                >
                  {WEB ? (
                    (() => {
                      const id = activeId()
                      return <RichEditor key={id} />
                    })()
                  ) : (
                    <BlockEditor />
                  )}
                </div>
              </ScrollView>
            </div>
          )
        })()}
      </div>
    </OfficeApp>
  )
}
