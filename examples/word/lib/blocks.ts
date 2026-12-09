import { ACCENT, type BlockStyle, type NativeBlock } from './model'

export interface ResolvedBlockStyle {
  bold: boolean
  italic: boolean
  underline: boolean
  family: string
  size: number
  color: string
  align: 'left' | 'center' | 'right'
  lineHeight: number
  marginTop: number
  marginBottom: number
}

const SANS = 'Arial'
const SERIF = 'Georgia'
const MONO = 'Courier New'

export function resolvedBlockStyle(block: NativeBlock): ResolvedBlockStyle {
  const style: BlockStyle = block.style ?? {}
  if (block.type === 'h1') {
    return {
      bold: true,
      italic: false,
      underline: false,
      family: SANS,
      size: 32,
      color: '#1b1b1b',
      align: 'left',
      lineHeight: 38,
      marginTop: 4,
      marginBottom: 12,
      ...style,
    }
  }
  if (block.type === 'h2') {
    return {
      bold: true,
      italic: false,
      underline: false,
      family: SANS,
      size: 23,
      color: ACCENT.main,
      align: 'left',
      lineHeight: 29,
      marginTop: 18,
      marginBottom: 8,
      ...style,
    }
  }
  if (block.type === 'h3') {
    return {
      bold: true,
      italic: false,
      underline: false,
      family: SANS,
      size: 18,
      color: '#201f1e',
      align: 'left',
      lineHeight: 24,
      marginTop: 14,
      marginBottom: 6,
      ...style,
    }
  }
  if (block.type === 'code') {
    return {
      bold: false,
      italic: false,
      underline: false,
      family: MONO,
      size: 12,
      color: '#24292f',
      align: 'left',
      lineHeight: 18,
      marginTop: 6,
      marginBottom: 10,
      ...style,
    }
  }
  return {
    bold: false,
    italic: false,
    underline: false,
    family: block.type === 'quote' ? SERIF : SERIF,
    size: 16,
    color: block.type === 'quote' ? '#605e5c' : '#262626',
    align: 'left',
    lineHeight: 28,
    marginTop: 0,
    marginBottom: 10,
    ...style,
  }
}

export function toggleBlockMark(
  block: NativeBlock,
  key: 'bold' | 'italic' | 'underline'
): NativeBlock {
  const style = resolvedBlockStyle(block)
  return { ...block, style: { ...block.style, [key]: !style[key] } }
}
