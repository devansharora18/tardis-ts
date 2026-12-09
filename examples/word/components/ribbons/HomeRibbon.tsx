import { pasteClipboard, type SceneNode } from '@devansharora18/tardis-ts/scene'
import { BigCommand, Ribbon, RibbonGroup, SmallCommand } from '../../../shared/office'
import { escapeHtml } from '../../lib/html'
import { ACCENT } from '../../lib/model'
import {
  insertRichHtml,
  richClear,
  richCommand,
  richFamily,
  richRedo,
  richSize,
  richUndo,
} from '../../lib/rich'
import { copyAll } from '../../lib/actions'
import { FONT_FAMILIES, FONT_SIZES, formatState } from '../../lib/store'
import { ColorSwatches } from '../ColorSwatches'

function nextSize(direction: -1 | 1): number {
  const current = formatState().size
  let index = 0
  for (let i = 0; i < FONT_SIZES.length; i += 1) {
    if (Math.abs(FONT_SIZES[i]! - current) < Math.abs(FONT_SIZES[index]! - current)) {
      index = i
    }
  }
  return FONT_SIZES[Math.min(FONT_SIZES.length - 1, Math.max(0, index + direction))]!
}
export function HomeRibbon(): SceneNode {
  return (
    <Ribbon accent={ACCENT} wrap={true}>
      <RibbonGroup label="Clipboard">
        <BigCommand
          icon="paste"
          label="Paste"
          accent={ACCENT}
          onClick={() => {
            const apply = (text: string): void => {
              insertRichHtml(escapeHtml(text).replace(/\n/g, '<br>'))
            }
            if (typeof navigator !== 'undefined' && navigator.clipboard?.readText) {
              void navigator.clipboard.readText().then(apply)
            } else {
              pasteClipboard(apply)
            }
          }}
        />
        <SmallCommand icon="copy" label="Copy all" accent={ACCENT} onClick={copyAll} />
      </RibbonGroup>
      <RibbonGroup label="Font">
        <div style={{ flexDirection: 'column', gap: 3, alignItems: 'center' }}>
          <div style={{ flexDirection: 'row', gap: 1 }}>
            <SmallCommand
              icon="bold"
              ariaLabel="Bold"
              accent={ACCENT}
              active={() => formatState().bold}
              onClick={() => richCommand('bold')}
            />
            <SmallCommand
              icon="italic"
              ariaLabel="Italic"
              accent={ACCENT}
              active={() => formatState().italic}
              onClick={() => richCommand('italic')}
            />
            <SmallCommand
              icon="underline"
              ariaLabel="Underline"
              accent={ACCENT}
              active={() => formatState().underline}
              onClick={() => richCommand('underline')}
            />
            <SmallCommand
              icon="close"
              ariaLabel="Clear formatting"
              accent={ACCENT}
              onClick={richClear}
            />
          </div>
          <div style={{ flexDirection: 'row', gap: 1, alignItems: 'center' }}>
            {FONT_FAMILIES.map((font) => (
              <SmallCommand
                key={font.label}
                icon="font"
                label={font.label}
                accent={ACCENT}
                active={() => formatState().family === font.value}
                onClick={() => richFamily(font.value)}
                width={50}
              />
            ))}
            <SmallCommand
              icon="minus"
              ariaLabel="Decrease font size"
              accent={ACCENT}
              onClick={() => richSize(nextSize(-1))}
            />
            <div
              role="button"
              tabIndex={0}
              aria-label="Next font size"
              onClick={() => richSize(nextSize(1))}
              style={{
                width: 30,
                height: 22,
                alignItems: 'center',
                justifyContent: 'center',
                borderWidth: 1,
                borderColor: '#d2d0ce',
                backgroundColor: '#ffffff',
              }}
            >
              <span id="word-font-size" style={{ fontSize: 10.5 }}>
                {String(formatState().size)}
              </span>
            </div>
            <SmallCommand
              icon="plus"
              ariaLabel="Increase font size"
              accent={ACCENT}
              onClick={() => richSize(nextSize(1))}
            />
          </div>
        </div>
      </RibbonGroup>
      <RibbonGroup label="Color">
        <ColorSwatches />
      </RibbonGroup>
      <RibbonGroup label="Paragraph">
        <div style={{ flexDirection: 'column', gap: 1 }}>
          <div style={{ flexDirection: 'row', gap: 1 }}>
            <SmallCommand
              icon="alignLeft"
              ariaLabel="Align left"
              accent={ACCENT}
              active={() => formatState().align === 'left'}
              onClick={() => richCommand('justifyLeft')}
            />
            <SmallCommand
              icon="alignCenter"
              ariaLabel="Align center"
              accent={ACCENT}
              active={() => formatState().align === 'center'}
              onClick={() => richCommand('justifyCenter')}
            />
            <SmallCommand
              icon="alignRight"
              ariaLabel="Align right"
              accent={ACCENT}
              active={() => formatState().align === 'right'}
              onClick={() => richCommand('justifyRight')}
            />
          </div>
          <div style={{ flexDirection: 'row', gap: 1 }}>
            <SmallCommand
              icon="list"
              ariaLabel="Bullets"
              accent={ACCENT}
              onClick={() => richCommand('insertUnorderedList')}
            />
            <SmallCommand
              icon="list"
              ariaLabel="Numbering"
              accent={ACCENT}
              onClick={() => richCommand('insertOrderedList')}
            />
            <SmallCommand
              icon="comment"
              ariaLabel="Quote"
              accent={ACCENT}
              onClick={() => richCommand('formatBlock', '<blockquote>')}
            />
          </div>
        </div>
      </RibbonGroup>
      <RibbonGroup label="Styles">
        <div style={{ flexDirection: 'column', gap: 1 }}>
          <div style={{ flexDirection: 'row', gap: 1 }}>
            <SmallCommand
              icon="page"
              label="Normal"
              accent={ACCENT}
              onClick={() => richCommand('formatBlock', '<p>')}
              width={66}
            />
            <SmallCommand
              icon="font"
              label="Title"
              accent={ACCENT}
              onClick={() => richCommand('formatBlock', '<h1>')}
              width={58}
            />
          </div>
          <div style={{ flexDirection: 'row', gap: 1 }}>
            <SmallCommand
              icon="font"
              label="Heading 1"
              accent={ACCENT}
              onClick={() => richCommand('formatBlock', '<h2>')}
              width={78}
            />
            <SmallCommand
              icon="font"
              label="Heading 2"
              accent={ACCENT}
              onClick={() => richCommand('formatBlock', '<h3>')}
              width={78}
            />
          </div>
        </div>
      </RibbonGroup>
      <RibbonGroup label="History">
        <BigCommand icon="undo" label="Undo" accent={ACCENT} onClick={richUndo} />
        <BigCommand icon="redo" label="Redo" accent={ACCENT} onClick={richRedo} />
      </RibbonGroup>
    </Ribbon>
  )
}
