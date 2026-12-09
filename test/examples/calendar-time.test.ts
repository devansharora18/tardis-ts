import { describe, expect, it } from 'vitest'
import { ALL_DAY, normalizeTime, sortTime } from '../../examples-extra/calendar/date'

describe('calendar times', () => {
  it('normalizes 24-hour times and rejects anything else', () => {
    expect(normalizeTime('9:30')).toBe('09:30')
    expect(normalizeTime('09:30')).toBe('09:30')
    expect(normalizeTime(' 23:59 ')).toBe('23:59')
    expect(normalizeTime('24:00')).toBeNull()
    expect(normalizeTime('12:60')).toBeNull()
    expect(normalizeTime('noon')).toBeNull()
    expect(normalizeTime('1230')).toBeNull()
  })

  it('treats an empty time as all day, sorted first', () => {
    expect(normalizeTime('  ')).toBe(ALL_DAY)
    expect(sortTime(ALL_DAY)).toBe('00:00')
    expect(sortTime('09:30')).toBe('09:30')
  })
})
