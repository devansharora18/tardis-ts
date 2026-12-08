import { dynamic, jsx, type SceneNode } from '@devansharora18/tardis-ts/scene'
import { office } from '../../shared/office'
import { ACCENT } from '../lib/model'
import { activeSheet, addSheet, sheets, switchSheet } from '../lib/store'

export function SheetTabs(): SceneNode {
  return jsx(
    'div',
    {
      id: 'sheet-tabs',
      style: {
        height: 28,
        minHeight: 28,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 2,
        paddingLeft: 6,
        paddingRight: 8,
        backgroundColor: office.chrome,
        borderColor: office.borderSoft,
        borderWidth: 1,
      },
    },
    jsx(
      'div',
      {
        role: 'button',
        tabIndex: 0,
        'aria-label': 'Previous sheet',
        onClick: () => switchSheet(activeSheet() - 1),
        style: {
          width: 22,
          height: 22,
          alignItems: 'center',
          justifyContent: 'center',
        },
      },
      jsx('span', { style: { fontSize: 11, color: office.muted } }, '‹')
    ),
    jsx(
      'div',
      {
        role: 'button',
        tabIndex: 0,
        'aria-label': 'Next sheet',
        onClick: () => switchSheet(activeSheet() + 1),
        style: {
          width: 22,
          height: 22,
          alignItems: 'center',
          justifyContent: 'center',
        },
      },
      jsx('span', { style: { fontSize: 11, color: office.muted } }, '›')
    ),
    dynamic(() =>
      jsx(
        'div',
        { style: { flexDirection: 'row', alignItems: 'center', gap: 2, flexGrow: 1 } },
        ...sheets().map((entry, index) =>
          jsx(
            'div',
            {
              key: entry.name,
              role: 'tab',
              tabIndex: 0,
              'aria-label': `Sheet ${entry.name}`,
              'aria-selected': index === activeSheet() ? 'true' : 'false',
              onClick: () => switchSheet(index),
              style: {
                height: 24,
                paddingLeft: 12,
                paddingRight: 12,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: index === activeSheet() ? office.surface : 'transparent',
                borderColor: index === activeSheet() ? ACCENT.main : 'transparent',
                borderWidth: 1,
              },
            },
            jsx(
              'span',
              {
                style: {
                  fontSize: 11,
                  color: index === activeSheet() ? ACCENT.main : office.muted,
                  fontWeight: index === activeSheet() ? 600 : 400,
                },
              },
              entry.name
            )
          )
        ),
        jsx(
          'div',
          {
            role: 'button',
            tabIndex: 0,
            'aria-label': 'Add sheet',
            onClick: addSheet,
            style: {
              width: 24,
              height: 22,
              alignItems: 'center',
              justifyContent: 'center',
            },
          },
          jsx('span', { style: { fontSize: 14, color: ACCENT.main } }, '+')
        )
      )
    )
  )
}
