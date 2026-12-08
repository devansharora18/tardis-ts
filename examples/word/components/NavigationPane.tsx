import { dynamic, jsx, TextField, type SceneNode } from '@devansharora18/tardis-ts/scene'
import { Icon, office } from '../../shared/office'
import { newDoc, removeDoc, selectDoc } from '../lib/actions'
import { wordCount } from '../lib/markdown'
import type { Doc } from '../lib/model'
import { ACCENT } from '../lib/model'
import {
  activeId,
  docs,
  navCompact,
  query,
  setNavOpen,
  setQuery,
  setStatus,
  titleOf,
  viewport,
} from '../lib/store'

export function NavigationPane(props: { full?: boolean }): SceneNode {
  const filtered = (): Doc[] => {
    const text = query().trim().toLowerCase()
    if (text === '') return docs()
    return docs().filter(
      (doc) =>
        doc.title.toLowerCase().includes(text) ||
        doc.content.toLowerCase().includes(text)
    )
  }
  return jsx(
    'div',
    {
      style: {
        width: props.full ? viewport.width() : 214,
        minWidth: props.full ? 0 : 214,
        flexGrow: props.full ? 1 : 0,
        flexDirection: 'column',
        backgroundColor: office.chrome,
        borderColor: office.borderSoft,
        borderWidth: 1,
      },
    },
    jsx(
      'div',
      { style: { padding: 10, gap: 6 } },
      jsx(
        'div',
        { style: { flexDirection: 'row', alignItems: 'center', gap: 6 } },
        jsx(
          'span',
          { style: { fontSize: 12, fontWeight: 600, color: office.ink, flexGrow: 1 } },
          'Navigation'
        ),
        props.full
          ? jsx(
              'span',
              {
                role: 'button',
                tabIndex: 0,
                'aria-label': 'Close navigation',
                onClick: () => {
                  setNavOpen(false)
                  setStatus('Navigation closed')
                },
                style: { fontSize: 14, color: office.dim, padding: 3 },
              },
              '×'
            )
          : null
      ),
      jsx(TextField, {
        value: () => query(),
        onChange: setQuery,
        ariaLabel: 'Search documents',
        width: props.full ? viewport.width() - 26 : 188,
        height: 26,
        padding: 4,
        lineHeight: 16,
        fontSize: 11,
        backgroundColor: office.surface,
        color: office.ink,
        placeholderColor: office.dim,
        selectionColor: ACCENT.tint,
        caretColor: ACCENT.main,
        borderWidth: 1,
        borderColor: office.border,
        borderRadius: 2,
        placeholder: 'Search documents',
      }),
      jsx(
        'span',
        {
          style: {
            fontSize: 9.5,
            color: office.muted,
            marginTop: 4,
          },
        },
        'DOCUMENTS'
      )
    ),
    dynamic(() =>
      jsx(
        'div',
        { style: { flexDirection: 'column', gap: 2, paddingLeft: 6, paddingRight: 6 } },
        ...filtered().map((doc) =>
        jsx(
          'div',
          {
            key: doc.id,
            role: 'button',
            tabIndex: 0,
            'aria-label': `Open ${doc.title}`,
            onClick: () => selectDoc(doc.id),
            style: {
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              paddingTop: 5,
              paddingBottom: 5,
              paddingLeft: 6,
              paddingRight: 6,
              borderRadius: 2,
              backgroundColor:
                doc.id === activeId() ? ACCENT.tint : 'transparent',
              borderWidth: 1,
              borderColor:
                doc.id === activeId() ? ACCENT.main : 'transparent',
            },
          },
          jsx(Icon, {
            name: 'page',
            size: 14,
            color: doc.id === activeId() ? ACCENT.main : office.muted,
          }),
          jsx(
            'div',
            { style: { flexGrow: 1, gap: 1 } },
            jsx(
              'span',
              {
                style: {
                  fontSize: 11,
                  color: doc.id === activeId() ? ACCENT.dark : office.ink,
                  fontWeight: doc.id === activeId() ? 600 : 400,
                  whiteSpace: 'nowrap',
                },
              },
              titleOf(doc)
            ),
            jsx(
              'span',
              { style: { fontSize: 9, color: office.dim } },
              `${wordCount(doc.content)} words`
            )
          ),
          doc.id === activeId()
            ? jsx(
                'span',
                {
                  role: 'button',
                  tabIndex: 0,
                  'aria-label': `Delete ${doc.title}`,
                  onClick: () => removeDoc(doc.id),
                  style: {
                    width: 22,
                    height: 22,
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 12,
                    color: office.dim,
                  },
                },
                '×'
              )
            : null
        )
      ),
        filtered().length === 0
          ? jsx(
              'span',
              { style: { fontSize: 10, color: office.dim, padding: 8 } },
              'No matching documents'
            )
          : null
      )
    ),
    jsx('div', { style: { flexGrow: 1 } }),
    jsx(
      'div',
      {
        style: {
          padding: 10,
          gap: 8,
          borderColor: office.borderSoft,
          borderWidth: 1,
        },
      },
      jsx(
        'div',
        {
          role: 'button',
          tabIndex: 0,
          'aria-label': 'New document',
          onClick: newDoc,
          style: {
            height: 26,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: ACCENT.main,
            borderRadius: 2,
          },
        },
        jsx('span', { style: { fontSize: 11, color: '#ffffff', fontWeight: 600 } }, '+ New document')
      ),
      jsx(
        'span',
        { style: { fontSize: 9.5, color: office.muted } },
        dynamic(() => `${docs().length} documents · local storage`)
      )
    )
  )
}
