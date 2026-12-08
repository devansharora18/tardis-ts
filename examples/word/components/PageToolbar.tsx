import { dynamic, jsx, type SceneNode } from '@devansharora18/tardis-ts/scene'
import { office } from '../../shared/office'
import { readingMinutes, wordCount } from '../lib/markdown'
import { ACCENT } from '../lib/model'
import {
  active,
  setSourceOpen,
  setStatus,
  sourceOpen,
} from '../lib/store'

export function PageToolbar(): SceneNode {
  const toggle = (
    id: string,
    label: string,
    active: boolean,
    onClick: () => void
  ): SceneNode =>
    jsx(
      'div',
      {
        id,
        role: 'button',
        tabIndex: 0,
        onClick,
        style: {
          height: 22,
          paddingLeft: 9,
          paddingRight: 9,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: active ? ACCENT.tint : 'transparent',
          borderWidth: 1,
          borderColor: active ? ACCENT.main : 'transparent',
          borderRadius: 2,
        },
      },
      jsx(
        'span',
        {
          style: {
            fontSize: 10.5,
            color: active ? ACCENT.dark : office.muted,
            fontWeight: active ? 600 : 400,
          },
        },
        label
      )
    )
  return jsx(
    'div',
    {
      style: {
        height: 31,
        minHeight: 31,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingLeft: 14,
        paddingRight: 10,
        backgroundColor: office.chrome,
        borderColor: office.borderSoft,
        borderWidth: 1,
      },
    },
    jsx(
      'span',
      { style: { fontSize: 10.5, color: office.muted } },
      sourceOpen() ? 'EDITING MARKDOWN SOURCE' : 'READING VIEW'
    ),
    jsx('div', { style: { flexGrow: 1 } }),
    jsx(
      'span',
      { style: { fontSize: 10.5, color: office.muted } },
      `${wordCount(active().content)} words · ${readingMinutes(active().content)} min read`
    ),
    toggle('reading-toggle', 'Reading view', !sourceOpen(), () => {
      setSourceOpen(false)
      setStatus('Reading view')
    }),
    toggle('source-toggle', 'Edit source', sourceOpen(), () => {
      setSourceOpen(true)
      setStatus('Markdown source open')
    })
  )
}
