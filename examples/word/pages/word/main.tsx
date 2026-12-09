import {
  dynamic,
  jsx,
  ScrollView,
  type SceneNode,
} from '@devansharora18/tardis-ts/scene'
import { OfficeApp, office } from '../../../shared/office'
import { NavigationPane } from '../../components/NavigationPane'
import { PageContent } from '../../components/PageContent'
import { RichEditor } from '../../components/RichEditor'
import { Ruler } from '../../components/Ruler'
import { FileRibbon } from '../../components/ribbons/FileRibbon'
import { HomeRibbon } from '../../components/ribbons/HomeRibbon'
import { InsertRibbon } from '../../components/ribbons/InsertRibbon'
import { LayoutRibbon } from '../../components/ribbons/LayoutRibbon'
import { ReviewRibbon } from '../../components/ribbons/ReviewRibbon'
import { ViewRibbon } from '../../components/ribbons/ViewRibbon'
import { readingMinutes, wordCount } from '../../lib/markdown'
import { ACCENT, PAGE_WIDTH } from '../../lib/model'
import { pageHeight } from '../../lib/page'
import {
  active,
  activeId,
  currentRibbonHeight,
  margin,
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
  if (tab === 'file') return jsx(FileRibbon, {})
  if (tab === 'insert') return jsx(InsertRibbon, {})
  if (tab === 'layout') return jsx(LayoutRibbon, {})
  if (tab === 'review') return jsx(ReviewRibbon, {})
  if (tab === 'view') return jsx(ViewRibbon, {})
  return jsx(HomeRibbon, {})
}

export function WordPage(): ReturnType<typeof jsx> {
  const canvasHeight = (): number =>
    Math.max(
      160,
      viewport.height() -
        (86 + currentRibbonHeight() + (rulerOn() ? 24 : 0))
    )
  return jsx(OfficeApp, {
    app: 'Tardis Word',
    initial: 'W',
    file: () => active().title,
    accent: ACCENT,
    fill: true,
    height: () => viewport.height(),
    tabs: ['File', 'Home', 'Insert', 'Layout', 'Review', 'View'],
    activeTab: () => tab(),
    onTab: (name) => setTab(name),
    renderRibbon,
    statusLeft: jsx(
      'span',
      { id: 'word-status', style: { color: '#ffffff', fontSize: 10.5 } },
      dynamic(() => status())
    ),
    statusCenter: jsx(
      'span',
      { id: 'word-stats', style: { color: '#ffffff', fontSize: 10.5 } },
      dynamic(
        () =>
          `Page 1 of 1 · ${wordCount(active().content)} words · ${readingMinutes(
            active().content
          )} min`
      )
    ),
    statusRight: jsx(
      'span',
      { id: 'word-locale', style: { color: '#ffffff', fontSize: 10.5 } },
      'English (United States)'
    ),
    children: [
      jsx(
        'div',
        { style: { flexGrow: 1, flexDirection: 'row', minHeight: 0 } },
        dynamic(() =>
          navOpen() ? jsx(NavigationPane, { full: navCompact() }) : null
        ),
        dynamic(() => {
          if (navOpen() && navCompact()) return null
          return jsx(
            'div',
            {
              style: {
                flexGrow: 1,
                flexDirection: 'column',
                minWidth: 0,
                backgroundColor: '#e6e6e6',
              },
            },
            dynamic(() =>
              rulerOn()
                ? jsx(
                    'div',
                    {
                      style: {
                        height: 24,
                        alignItems: 'center',
                        justifyContent: 'center',
                      },
                    },
                    jsx(Ruler, {})
                  )
                : null
            ),
            jsx(ScrollView, {
              height: () => canvasHeight(),
              contentHeight: () =>
                (measuredPage() > 0 ? measuredPage() : pageHeight()) + 40,
              showScrollbar: true,
              children: [
                jsx(
                  'div',
                  {
                    style: {
                      paddingTop: 16,
                      paddingBottom: 28,
                      alignItems: 'center',
                    },
                  },
                  WEB
                    ? dynamic(() => {
                        const id = activeId()
                        return jsx(RichEditor, { key: id })
                      })
                    : jsx(
                        'div',
                        {
                          role: 'document',
                          'aria-label': 'Document page',
                          style: {
                            width: PAGE_WIDTH,
                            minHeight: 760,
                            padding: margin(),
                            gap: 2,
                            backgroundColor: office.surface,
                            borderWidth: 1,
                            borderColor: office.border,
                          },
                        },
                        dynamic(() => jsx(PageContent, {}))
                      )
                ),
              ],
            })
          )
        })
      ),
    ],
  })
}
