// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import {
  htmlText,
  htmlToMarkdown,
  markdownToHtml,
} from '../../examples/word/lib/html'

describe('word rich html', () => {
  it('converts markdown blocks and inline runs to editor html', () => {
    const html = markdownToHtml(`# Title

A **bold** and *italic* line with \`code\` and <u>under</u>.

| Name | Value |
| --- | --- |
| Alpha | 1 |

- one
- two

1. first
2. second

> quoted

\`\`\`
block
\`\`\`
`)
    expect(html).toContain('<h1>Title</h1>')
    expect(html).toContain('<strong>bold</strong>')
    expect(html).toContain('<em>italic</em>')
    expect(html).toContain('<code>code</code>')
    expect(html).toContain('<u>under</u>')
    expect(html).toContain('<table>')
    expect(html).toContain('<ul><li>one</li><li>two</li></ul>')
    expect(html).toContain('<ol><li>first</li><li>second</li></ol>')
    expect(html).toContain('<blockquote>')
    expect(html).toContain('<pre><code>block</code></pre>')
  })

  it('round-trips blocks and inline marks back to markdown', () => {
    const markdown = htmlToMarkdown(
      '<h1>Title</h1><p>A <strong>bold</strong> line with <em>italic</em>, <u>under</u>, <code>code</code>.</p>' +
        '<ul><li>one</li><li>two</li></ul>' +
        '<table><tr><th>Name</th><th>Value</th></tr><tr><td>Alpha</td><td>1</td></tr></table>'
    )
    expect(markdown).toContain('# Title')
    expect(markdown).toContain('**bold**')
    expect(markdown).toContain('*italic*')
    expect(markdown).toContain('<u>under</u>')
    expect(markdown).toContain('`code`')
    expect(markdown).toContain('- one')
    expect(markdown).toContain('| Name | Value |')
  })

  it('keeps styled spans in the html while plain text strips tags', () => {
    const html =
      '<p><span style="font-family: Arial; font-size: 24px; color: rgb(192, 0, 0)">Brand</span></p>'
    expect(htmlText(html)).toBe('Brand')
    expect(htmlToMarkdown(html)).toContain('Brand')
  })
})
