import { TextField, untrack, type SceneNode } from '@devansharora18/tardis-ts/scene'
import { office } from '../../shared/office'
import { focusBlock, updateBlock } from '../lib/actions'
import { resolvedBlockStyle } from '../lib/blocks'
import { PAGE_WIDTH, type NativeBlock } from '../lib/model'
import { active, blockVersion, margin, spacing } from '../lib/store'
import { PageTable } from './PageTable'

function blockField(block: NativeBlock, index: number, widthOffset: number): SceneNode {
  return (
    <TextField
      defaultValue={() => active().blocks[index]?.text ?? ''}
      onChange={(value: string) => updateBlock(index, value)}
      onFocus={() => focusBlock(index)}
      caretOnFocus="end"
      ariaLabel={`Edit block ${index + 1}`}
      multiline={true}
      rows={1}
      width={() => PAGE_WIDTH - margin() * 2 - 2 - widthOffset}
      padding={2}
      lineHeight={() => {
        const style = resolvedBlockStyle(active().blocks[index] ?? block)
        return block.type === 'p' || block.type === 'li' || block.type === 'quote'
          ? Math.round(style.size * 1.5 * spacing())
          : style.lineHeight
      }}
      fontSize={() => resolvedBlockStyle(active().blocks[index] ?? block).size}
      fontWeight={() => (resolvedBlockStyle(active().blocks[index] ?? block).bold ? 650 : 400)}
      fontStyle={() =>
        resolvedBlockStyle(active().blocks[index] ?? block).italic ? 'italic' : 'normal'
      }
      textAlign={() => resolvedBlockStyle(active().blocks[index] ?? block).align}
      fontFamily={() => resolvedBlockStyle(active().blocks[index] ?? block).family}
      color={() => resolvedBlockStyle(active().blocks[index] ?? block).color}
      backgroundColor="transparent"
      placeholderColor={office.dim}
      selectionColor="#cfe8dc"
      caretColor={office.ink}
      borderWidth={0}
      borderColor="transparent"
      borderRadius={0}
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
        {blockField(block, index, 22)}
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
  const multiline = block.text.includes('\n')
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
        const blocks = untrack(() => active().blocks)
        return blocks.map((block, index) => blockNode(block, index))
      })()}
    </div>
  )
}
