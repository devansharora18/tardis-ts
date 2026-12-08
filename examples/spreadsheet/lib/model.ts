import { accents, type Accent } from '../../shared/office'
import { cellRef, columnName, type Cells } from './formula'

export type { Cells }

export const ROWS = 100_000
export const ROW_HEIGHT = 27
export const ROW_HEADER = 46
export const HEADER_HEIGHT = 26
export const COLUMNS = Array.from({ length: 10 }, (_, index) => columnName(index))
export const ACCENT: Accent = accents.excel
export const STORAGE_KEY = 'tardis-ts.sheet.workbook.v2'

export type NumberFormat = 'general' | 'currency' | 'percent' | 'number'
export interface CellFormat {
  bold?: boolean
  italic?: boolean
  underline?: boolean
  fill?: string
  color?: string
  align?: 'left' | 'center' | 'right'
  number?: NumberFormat
  decimals?: number
}
export type Formats = Record<string, CellFormat>
export interface Sheet {
  name: string
  cells: Cells
  formats: Formats
}
export interface CellPos {
  row: number
  column: number
}
export interface Snapshot {
  sheets: Sheet[]
  activeSheet: number
}
export interface RowData {
  cells: Array<string | undefined>
  formats: Array<CellFormat | undefined>
}
export interface Range {
  top: number
  left: number
  bottom: number
  right: number
}

export const FILL_COLORS = ['#107c41', '#c00000', '#ffc000', '#4472c4', '#7030a0', '#ffffff']

export function seedFormats(): Formats {
  const formats: Formats = {}
  for (let column = 0; column < COLUMNS.length; column += 1) {
    formats[cellRef(0, column)] = {
      bold: true,
      fill: ACCENT.main,
      color: '#ffffff',
      align: 'center',
    }
  }
  for (let row = 1; row <= 5; row += 1) {
    for (let column = 3; column <= 5; column += 1) {
      formats[cellRef(row, column)] = { number: 'currency', decimals: 2 }
    }
    formats[cellRef(row, 6)] = { number: 'percent', decimals: 1 }
  }
  formats.G8 = { number: 'percent', decimals: 1, bold: true, fill: ACCENT.tint }
  for (let column = 0; column <= 6; column += 1) {
    formats[cellRef(7, column)] = {
      ...(formats[cellRef(7, column)] ?? {}),
      bold: true,
      fill: ACCENT.tint,
    }
  }
  formats.B8 = { bold: true, fill: ACCENT.tint, number: 'number', decimals: 0 }
  formats.D8 = { bold: true, fill: ACCENT.tint, number: 'currency', decimals: 2 }
  formats.E8 = { bold: true, fill: ACCENT.tint, number: 'currency', decimals: 2 }
  formats.F8 = { bold: true, fill: ACCENT.tint, number: 'currency', decimals: 2 }
  formats.D10 = { number: 'currency', decimals: 2 }
  formats.G10 = { number: 'percent', decimals: 1 }
  const status: Array<[string, string, string]> = [
    ['H2', '#e2f0d9', '#0b5e31'],
    ['H3', '#fff4ce', '#7a4f01'],
    ['H4', '#e2f0d9', '#0b5e31'],
    ['H5', '#fde7e9', '#a4262c'],
    ['H6', '#e2f0d9', '#0b5e31'],
  ]
  for (const [ref, fill, color] of status) {
    formats[ref] = { ...(formats[ref] ?? {}), fill, color, align: 'center' }
  }
  return formats
}

export function seedCells(): Cells {
  return {
    A1: 'Item',
    B1: 'Units',
    C1: 'Unit Price',
    D1: 'Revenue',
    E1: 'Cost',
    F1: 'Margin',
    G1: 'Margin %',
    H1: 'Status',
    I1: 'Owner',
    J1: 'Region',
    A2: 'Widget Pro',
    B2: '120',
    C2: '49.5',
    D2: '=B2*C2',
    E2: '=D2*0.62',
    F2: '=D2-E2',
    G2: '=F2/D2',
    H2: 'On track',
    I2: 'Dana',
    J2: 'West',
    A3: 'Widget Air',
    B3: '86',
    C3: '39',
    D3: '=B3*C3',
    E3: '=D3*0.62',
    F3: '=D3-E3',
    G3: '=F3/D3',
    H3: 'At risk',
    I3: 'Miles',
    J3: 'East',
    A4: 'Widget Mini',
    B4: '214',
    C4: '24.75',
    D4: '=B4*C4',
    E4: '=D4*0.62',
    F4: '=D4-E4',
    G4: '=F4/D4',
    H4: 'On track',
    I4: 'Rae',
    J4: 'West',
    A5: 'Widget Max',
    B5: '54',
    C5: '89',
    D5: '=B5*C5',
    E5: '=D5*0.62',
    F5: '=D5-E5',
    G5: '=F5/D5',
    H5: 'Behind',
    I5: 'Noah',
    J5: 'Central',
    A6: 'Services',
    B6: '32',
    C6: '150',
    D6: '=B6*C6',
    E6: '=D6*0.62',
    F6: '=D6-E6',
    G6: '=F6/D6',
    H6: 'On track',
    I6: 'Iris',
    J6: 'East',
    A8: 'Total',
    B8: '=SUM(B2:B6)',
    D8: '=SUM(D2:D6)',
    E8: '=SUM(E2:E6)',
    F8: '=SUM(F2:F6)',
    G8: '=F8/D8',
    A10: 'Q1 target',
    D10: '=D8*1.18',
    G10: '=G8+0.02',
    A12: 'Notes',
    A13: 'Unit price held flat through Q1. Services margin assumes 62% delivery cost.',
  }
}

export function seedSheets(): Sheet[] {
  return [
    { name: 'Q4 Budget', cells: seedCells(), formats: seedFormats() },
    {
      name: 'Assumptions',
      cells: {
        A1: 'Driver',
        B1: 'Value',
        C1: 'Notes',
        A2: 'Unit growth',
        B2: '0.12',
        C2: 'Applied to Q1 plan',
        A3: 'Price growth',
        B3: '0.03',
        C3: 'Held flat on services',
        A4: 'Delivery cost',
        B4: '0.62',
        C4: 'Share of revenue',
        A5: 'Target margin',
        B5: '0.32',
        C5: 'Board commitment',
      },
      formats: {
        A1: { bold: true, fill: ACCENT.main, color: '#ffffff' },
        B1: { bold: true, fill: ACCENT.main, color: '#ffffff' },
        C1: { bold: true, fill: ACCENT.main, color: '#ffffff' },
        B2: { number: 'percent', decimals: 0 },
        B3: { number: 'percent', decimals: 0 },
        B4: { number: 'percent', decimals: 0 },
        B5: { number: 'percent', decimals: 0 },
      },
    },
  ]
}

export function loadWorkbook(): Sheet[] | null {
  if (typeof localStorage === 'undefined') return null
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as { sheets?: Sheet[] }
    if (!Array.isArray(parsed.sheets) || parsed.sheets.length === 0) return null
    const sheets = parsed.sheets.filter(
      (sheet) =>
        sheet &&
        typeof sheet.name === 'string' &&
        sheet.cells &&
        typeof sheet.cells === 'object' &&
        sheet.formats &&
        typeof sheet.formats === 'object'
    )
    return sheets.length > 0 ? sheets : null
  } catch {
    return null
  }
}
