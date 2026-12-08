import { jsx, type SceneNode } from '@devansharora18/tardis-ts/scene'
import { office } from '../../shared/office'
import { inline } from '../lib/inline'
import { parseMarkdown, type Block } from '../lib/markdown'
import { ACCENT, MONO, SERIF } from '../lib/model'
import { measurePage } from '../lib/page'
import {
  active,
  bodySize,
  margin,
  spacing,
} from '../lib/store'
import { PageTable } from './PageTable'

export function PageContent(): SceneNode {
  const doc = active()
  const blocks = parseMarkdown(doc.content)
  const body = {
    fontFamily: SERIF,
    fontSize: bodySize(),
    lineHeight: Math.round(bodySize() * 1.5 * spacing()),
    color: '#262626',
  }
  const page = jsx(
    'div',
    { style: { flexGrow: 1 } },
    ...blocks.map((block: Block, index) => {
      if (block.type === 'h1') {
        return jsx(
          'p',
          { key: index, style: { marginTop: 2, marginBottom: 10, flexWrap: 'wrap' } },
          ...inline(block.text, {
            fontFamily: SERIF,
            fontSize: 32,
            fontWeight: 700,
            lineHeight: 38,
            color: '#1b1b1b',
          })
        )
      }
      if (block.type === 'h2') {
        return jsx(
          'p',
          { key: index, style: { marginTop: 16, marginBottom: 7, flexWrap: 'wrap' } },
          ...inline(block.text, {
            fontFamily: SERIF,
            fontSize: 23,
            fontWeight: 700,
            lineHeight: 29,
            color: ACCENT.dark,
          })
        )
      }
      if (block.type === 'h3') {
        return jsx(
          'p',
          { key: index, style: { marginTop: 12, marginBottom: 5, flexWrap: 'wrap' } },
          ...inline(block.text, {
            fontFamily: SERIF,
            fontSize: 18,
            fontWeight: 700,
            lineHeight: 24,
            color: office.ink,
          })
        )
      }
      if (block.type === 'li') {
        return jsx(
          'div',
          {
            key: index,
            style: {
              flexDirection: 'row',
              gap: 8,
              marginBottom: 3,
              paddingLeft: 6,
            },
          },
          jsx(
            'span',
            {
              style: {
                width: block.marker === '•' ? 12 : 20,
                fontFamily: SERIF,
                fontSize: bodySize(),
                lineHeight: body.lineHeight,
                color: ACCENT.main,
                textAlign: 'right',
              },
            },
            block.marker ?? '•'
          ),
          jsx('p', { style: { flexGrow: 1, flexWrap: 'wrap', marginTop: 0, marginBottom: 0 } }, ...inline(block.text, body))
        )
      }
      if (block.type === 'quote') {
        return jsx(
          'div',
          {
            key: index,
            style: {
              flexDirection: 'row',
              flexWrap: 'wrap',
              alignItems: 'baseline',
              paddingLeft: 14,
              paddingTop: 3,
              paddingBottom: 3,
              marginTop: 8,
              marginBottom: 10,
              borderColor: ACCENT.main,
              borderWidth: 2,
              backgroundColor: '#f7f9fc',
            },
          },
          ...inline(block.text, {
            ...body,
            fontStyle: 'italic',
            color: office.muted,
          })
        )
      }
      if (block.type === 'code') {
        return jsx(
          'div',
          {
            key: index,
            style: {
              padding: 10,
              marginTop: 6,
              marginBottom: 10,
              borderWidth: 1,
              borderColor: office.borderSoft,
              backgroundColor: '#f8f8f8',
            },
          },
          jsx(
            'span',
            {
              style: {
                fontFamily: MONO,
                fontSize: 11.5,
                lineHeight: 18,
                color: '#24292f',
                whiteSpace: 'pre',
              },
            },
            block.text
          )
        )
      }
      if (block.type === 'table') {
        return jsx(PageTable, { key: index, rows: block.rows ?? [] })
      }
      if (block.type === 'rule') {
        return jsx('div', {
          key: index,
          role: 'separator',
          'aria-label': 'Divider',
          style: {
            height: 1,
            backgroundColor: office.border,
            marginTop: 14,
            marginBottom: 14,
          },
        })
      }
      return jsx(
        'p',
        { key: index, style: { marginTop: 0, marginBottom: 8, flexWrap: 'wrap' } },
        ...inline(block.text, body)
      )
    }),
    jsx(
      'div',
      {
        style: {
          marginTop: 22,
          paddingTop: 8,
          borderColor: office.borderSoft,
          borderWidth: 1,
          flexDirection: 'row',
          justifyContent: 'space-between',
        },
      },
      jsx(
        'span',
        { style: { fontFamily: SERIF, fontSize: 9.5, color: office.dim } },
        'Tardis Labs · Internal'
      ),
      jsx(
        'span',
        { style: { fontFamily: SERIF, fontSize: 9.5, color: office.dim } },
        'Page 1'
      )
    )
  )
  measurePage()
  return page
}
