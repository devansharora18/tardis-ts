import {
  createEffect,
  focusNode,
  RichTextEditor,
  type SceneNode,
} from '@devansharora18/tardis-ts/scene'
import { office } from '../../shared/office'
import {
  formatBlockCommand,
  mergeNativeBlock,
  navigateNativeBlock,
  redoNativeBlocks,
  splitNativeBlock,
  syncFormatFromCursor,
  undoNativeBlocks,
  updateBlockRuns,
} from '../lib/actions'
import { resolvedBlockStyle } from '../lib/blocks'
import { PAGE_WIDTH, runsOf, type NativeBlock } from '../lib/model'
import {
  active,
  blockVersion,
  formatState,
  margin,
  nativeCursor,
  setActiveBlock,
  setNativeCursor,
  setTypingStyle,
  spacing,
  typingStyle,
} from '../lib/store'
import { PageTable } from './PageTable'

const nodeIds = new Map<number, number>()

function blockField(
  block: NativeBlock,
  index: number,
  widthOffset: number,
  multiline = false
): SceneNode {
  const style = () => {
    blockVersion()
    return resolvedBlockStyle(active().blocks[index] ?? block)
  }
  const lineHeight = (): number => {
    const current = style()
    const entry = active().blocks[index] ?? block
    return entry.type === 'p' || entry.type === 'li' || entry.type === 'quote'
      ? Math.round(current.size * 1.5 * spacing())
      : current.lineHeight
  }
  return (
    <RichTextEditor
      runs={() => {
        blockVersion()
        return runsOf(active().blocks[index] ?? block)
      }}
      caret={() => {
        const cursor = nativeCursor()
        return cursor.block === index ? cursor.caret : 0
      }}
      anchor={() => {
        const cursor = nativeCursor()
        return cursor.block === index ? cursor.anchor : 0
      }}
      focused={() => {
        const cursor = nativeCursor()
        return cursor.block === index && cursor.focused
      }}
      onChange={(runs, caret, anchor) =>
        updateBlockRuns(index, runs, caret, anchor)
      }
      onSelection={(caret, anchor) => {
        setTypingStyle(null)
        setActiveBlock(index)
        setNativeCursor({ block: index, caret, anchor, focused: true })
        syncFormatFromCursor()
      }}
      onFocus={() => {
        setActiveBlock(index)
        setNativeCursor({ ...nativeCursor(), block: index, focused: true })
        syncFormatFromCursor()
      }}
      onBlur={() => {
        if (nativeCursor().block === index) {
          setNativeCursor({ ...nativeCursor(), focused: false })
        }
      }}
      onSplit={(offset) => splitNativeBlock(index, offset)}
      onMerge={(direction) => mergeNativeBlock(index, direction)}
      onNavigate={(direction) => navigateNativeBlock(index, direction)}
      onCommand={(command) => {
        setActiveBlock(index)
        const name =
          command === 'b'
            ? 'bold'
            : command === 'i'
              ? 'italic'
              : command === 'u'
                ? 'underline'
                : command
        formatBlockCommand(name)
      }}
      onUndo={undoNativeBlocks}
      onRedo={redoNativeBlocks}
      multiline={multiline}
      typingStyle={() => typingStyle() ?? formatState()}
      style={() => ({
        width: PAGE_WIDTH - margin() * 2 - 2 - widthOffset,
        fontSize: style().size,
        lineHeight: lineHeight(),
        fontFamily: style().family,
        color: style().color,
        textAlign: style().align,
        fontWeight: style().bold ? 650 : 400,
        fontStyle: style().italic ? 'italic' : 'normal',
      })}
      ariaLabel={`Edit block ${index + 1}`}
      selectionColor="#cfe8dc"
      caretColor="#1b1b1b"
      onNode={(id) => nodeIds.set(index, id)}
    />
  )
}

function blockNode(block: NativeBlock, index: number): SceneNode {
  if (block.type === 'rule') {
    return (
      <div
        key={index}
        style={{
          height: 1,
          backgroundColor: office.border,
          marginTop: 14,
          marginBottom: 14,
        }}
      />
    )
  }
  if (block.type === 'table') {
    return (
      <div key={index} style={{ marginTop: 8, marginBottom: 12 }}>
        <PageTable rows={block.rows ?? []} />
      </div>
    )
  }
  const style = resolvedBlockStyle(block)
  if (block.type === 'quote') {
    return (
      <div
        key={index}
        style={{
          flexDirection: 'row',
          paddingLeft: 14,
          paddingTop: 3,
          paddingBottom: 3,
          marginTop: 8,
          marginBottom: 10,
          borderColor: '#185abd',
          borderWidth: 2,
          backgroundColor: '#f7f9fc',
        }}
      >
        {blockField(block, index, 20)}
      </div>
    )
  }
  if (block.type === 'code') {
    return (
      <div
        key={index}
        style={{
          padding: 10,
          marginTop: 6,
          marginBottom: 10,
          borderWidth: 1,
          borderColor: office.borderSoft,
          backgroundColor: '#f8f8f8',
        }}
      >
        {blockField(block, index, 22, true)}
      </div>
    )
  }
  if (block.type === 'li') {
    return (
      <div
        key={index}
        style={{
          flexDirection: 'row',
          gap: 8,
          marginBottom: 3,
          paddingLeft: 6,
        }}
      >
        <span
          style={{
            width: block.marker === '•' ? 12 : 22,
            fontFamily: style.family,
            fontSize: style.size,
            lineHeight: style.lineHeight,
            color: '#185abd',
            textAlign: 'right',
          }}
        >
          {block.marker ?? '•'}
        </span>
        {blockField(block, index, 34)}
      </div>
    )
  }
  return (
    <div
      key={index}
      style={{
        marginTop: style.marginTop,
        marginBottom: style.marginBottom,
        flexDirection: 'column',
      }}
    >
      {blockField(block, index, 0)}
    </div>
  )
}

export function BlockEditor(): SceneNode {
  createEffect(() => {
    const cursor = nativeCursor()
    if (!cursor.focused) return
    const id = nodeIds.get(cursor.block)
    if (id !== undefined) focusNode(id)
  })
  return (
    <div
      role="document"
      aria-label="Document page"
      style={() => ({
        width: PAGE_WIDTH,
        minHeight: 860,
        padding: margin(),
        backgroundColor: '#ffffff',
        borderWidth: 1,
        borderColor: '#d2d0ce',
        gap: 2,
      })}
    >
      {(() => {
        blockVersion()
        const blocks = active().blocks
        return blocks.map((block, index) => blockNode(block, index))
      })()}
    </div>
  )
}
