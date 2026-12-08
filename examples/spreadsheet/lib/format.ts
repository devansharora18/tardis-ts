import { displayCell } from './formula'
import type { Cells, Formats } from './model'

export function round(value: number): string {
  return Number.isInteger(value) ? String(value) : String(Number(value.toFixed(2)))
}

export function groupNumber(value: number, decimals: number): string {
  const fixed = Math.abs(value).toFixed(decimals)
  const [whole, fraction] = fixed.split('.')
  const grouped = (whole ?? '0').replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  return `${value < 0 ? '-' : ''}${grouped}${fraction ? `.${fraction}` : ''}`
}

export function formattedText(
  ref: string,
  cells: Cells,
  formats: Formats,
  showFormulas: boolean
): string {
  const raw = cells[ref] ?? ''
  if (showFormulas && raw.startsWith('=')) return raw
  const text = displayCell(ref, cells)
  const format = formats[ref] ?? {}
  if (text.startsWith('#')) return text
  const value = Number(text)
  if (text.trim() === '' || !Number.isFinite(value)) return text
  const decimals =
    format.decimals ??
    (format.number === 'currency' ? 2 : format.number === 'percent' ? 1 : 0)
  if (format.number === 'currency') return `$${groupNumber(value, decimals)}`
  if (format.number === 'percent') return `${groupNumber(value * 100, decimals)}%`
  if (format.number === 'number') return groupNumber(value, decimals)
  return text
}

export function underline(text: string): string {
  return [...text].map((char) => `${char}\u0332`).join('')
}

export function isNumericText(text: string): boolean {
  return text.trim() !== '' && Number.isFinite(Number(text.replace(/[$,%]/g, '')))
}
