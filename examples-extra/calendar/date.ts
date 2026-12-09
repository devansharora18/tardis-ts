export interface DayCell {
  date: string
  day: number
  inMonth: boolean
}

export function monthGrid(year: number, month: number): DayCell[] {
  const first = new Date(year, month, 1)
  const start = new Date(year, month, 1 - first.getDay())
  const cells: DayCell[] = []
  for (let index = 0; index < 42; index += 1) {
    const date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + index)
    cells.push({
      date: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
        date.getDate()
      ).padStart(2, '0')}`,
      day: date.getDate(),
      inMonth: date.getMonth() === month,
    })
  }
  return cells
}

export function todayKey(now = new Date()): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`
}

export const ALL_DAY = 'All day'

/** `9:30` and `09:30` become `09:30`; empty becomes all-day; else null. */
export function normalizeTime(text: string): string | null {
  const trimmed = text.trim()
  if (trimmed === '') return ALL_DAY
  const match = /^(\d{1,2}):(\d{2})$/.exec(trimmed)
  if (!match) return null
  const hour = Number(match[1])
  const minute = Number(match[2])
  if (hour > 23 || minute > 59) return null
  return `${String(hour).padStart(2, '0')}:${match[2]}`
}

/** All-day events sort before timed ones. */
export function sortTime(time: string): string {
  return time === ALL_DAY ? '00:00' : time
}

export const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
export const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]
