import { type SceneNode } from '@devansharora18/tardis-ts/scene'
import { BigCommand, Ribbon, RibbonGroup, SmallCommand } from '../../../shared/office'
import { ACCENT } from '../../lib/model'
import {
  activeFormat,
  addSheet,
  aggregate,
  align,
  applyFormat,
  applyHeaderStyle,
  applyTotalStyle,
  changeDecimals,
  clearRange,
  copyRange,
  cutRange,
  deleteSheet,
  pasteRange,
  redo,
  setNumber,
  setStatus,
  sheets,
  sortRange,
  toggleBold,
  toggleItalic,
  toggleUnderline,
  undo,
} from '../../lib/store'
import { FillSwatches } from '../FillSwatches'

export function HomeRibbon(): SceneNode {
  return (
    <Ribbon accent={ACCENT} wrap={true}>
      <RibbonGroup label="Clipboard">
        <BigCommand icon="paste" label="Paste" onClick={pasteRange} accent={ACCENT} />
        <div style={{ flexDirection: 'column', gap: 1 }}>
          <SmallCommand icon="cut" label="Cut" onClick={cutRange} accent={ACCENT} />
          <SmallCommand icon="copy" label="Copy" onClick={copyRange} accent={ACCENT} />
        </div>
      </RibbonGroup>
      <RibbonGroup label="Font">
        <div style={{ flexDirection: 'column', gap: 3, alignItems: 'center' }}>
          <div style={{ flexDirection: 'row', gap: 1 }}>
            <SmallCommand
              icon="bold"
              ariaLabel="Bold"
              onClick={toggleBold}
              accent={ACCENT}
              active={() => activeFormat().bold === true}
            />
            <SmallCommand
              icon="italic"
              ariaLabel="Italic"
              onClick={toggleItalic}
              accent={ACCENT}
              active={() => activeFormat().italic === true}
            />
            <SmallCommand
              icon="underline"
              ariaLabel="Underline"
              onClick={toggleUnderline}
              accent={ACCENT}
              active={() => activeFormat().underline === true}
            />
            <SmallCommand
              icon="fill"
              ariaLabel="Fill"
              onClick={() => applyFormat({ fill: ACCENT.tint })}
              accent={ACCENT}
              active={() => activeFormat().fill === ACCENT.tint}
            />
          </div>
          <FillSwatches />
        </div>
      </RibbonGroup>
      <RibbonGroup label="Alignment">
        <div style={{ flexDirection: 'column', gap: 1 }}>
          <div style={{ flexDirection: 'row', gap: 1 }}>
            <SmallCommand
              icon="alignLeft"
              ariaLabel="Align left"
              onClick={() => align('left')}
              accent={ACCENT}
              active={() => activeFormat().align === 'left'}
            />
            <SmallCommand
              icon="alignCenter"
              ariaLabel="Align center"
              onClick={() => align('center')}
              accent={ACCENT}
              active={() => activeFormat().align === 'center'}
            />
            <SmallCommand
              icon="alignRight"
              ariaLabel="Align right"
              onClick={() => align('right')}
              accent={ACCENT}
              active={() => activeFormat().align === 'right'}
            />
          </div>
        </div>
      </RibbonGroup>
      <RibbonGroup label="Number">
        <div style={{ flexDirection: 'column', gap: 1 }}>
          <div style={{ flexDirection: 'row', gap: 1 }}>
            <SmallCommand
              icon="currency"
              label="$"
              onClick={() => setNumber('currency', 2)}
              accent={ACCENT}
              active={() => activeFormat().number === 'currency'}
            />
            <SmallCommand
              icon="percent"
              label="%"
              onClick={() => setNumber('percent', 1)}
              accent={ACCENT}
              active={() => activeFormat().number === 'percent'}
            />
            <SmallCommand
              icon="decimal"
              label=","
              onClick={() => setNumber('number', 0)}
              accent={ACCENT}
              active={() => activeFormat().number === 'number'}
            />
          </div>
          <div style={{ flexDirection: 'row', gap: 1 }}>
            <SmallCommand
              icon="plus"
              label=".0"
              onClick={() => changeDecimals(1)}
              accent={ACCENT}
            />
            <SmallCommand
              icon="minus"
              label=".0"
              onClick={() => changeDecimals(-1)}
              accent={ACCENT}
            />
          </div>
        </div>
      </RibbonGroup>
      <RibbonGroup label="Styles">
        <BigCommand icon="table" label="Header" onClick={applyHeaderStyle} accent={ACCENT} />
        <BigCommand icon="sum" label="Total" onClick={applyTotalStyle} accent={ACCENT} />
      </RibbonGroup>
      <RibbonGroup label="Cells">
        <BigCommand icon="plus" label="New sheet" onClick={addSheet} accent={ACCENT} />
        <SmallCommand
          icon="minus"
          label="Delete sheet"
          onClick={deleteSheet}
          accent={ACCENT}
          disabled={() => sheets().length === 1}
        />
      </RibbonGroup>
      <RibbonGroup label="Editing">
        <BigCommand icon="sum" label="AutoSum" onClick={() => aggregate('SUM')} accent={ACCENT} />
        <BigCommand icon="sort" label="Sort A→Z" onClick={() => sortRange(1)} accent={ACCENT} />
        <div style={{ flexDirection: 'column', gap: 1 }}>
          <SmallCommand icon="close" label="Clear" onClick={clearRange} accent={ACCENT} />
        </div>
      </RibbonGroup>
      <RibbonGroup label="History">
        <BigCommand icon="undo" label="Undo" onClick={undo} accent={ACCENT} />
        <BigCommand icon="redo" label="Redo" onClick={redo} accent={ACCENT} />
      </RibbonGroup>
    </Ribbon>
  )
}
