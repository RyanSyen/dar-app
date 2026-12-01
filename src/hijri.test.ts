import { afterEach, expect, it, vi } from 'vitest'
import { daysToRamadan, hijriDate } from './hijri'

const day = (s: string) => new Date(`${s}T12:00:00`)

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

it.each([
  ['2025-03-01', '1 Ramadan 1446'],
  ['2026-02-18', '1 Ramadan 1447'],
  ['2026-12-01', '21 Jumada II 1448'],
])('%s is %s', (date, hijri) => {
  expect(hijriDate(day(date))).toBe(hijri)
})

it('names every month as Intl does', () => {
  const intl = new Intl.DateTimeFormat('en-GB-u-ca-islamic-umalqura', { day: 'numeric', month: 'long', year: 'numeric' })
  for (let i = 0; i < 400; i++) {
    const d = new Date(2026, 0, 1 + i, 12)
    expect(hijriDate(d)).toBe(intl.format(d).replace(/ AH$/, ''))
  }
})

it.each([
  ['2026-02-17', 1],
  ['2026-02-11', 7],
  ['2026-02-18', 0],
  ['2026-03-01', 0],
])('%s: %d days to Ramadan', (date, days) => {
  expect(daysToRamadan(day(date))).toBe(days)
})

it('looks ahead to the next year after Ramadan', () => {
  expect(daysToRamadan(day('2026-03-25'))).toBeGreaterThan(300)
})

it('works when the browser has no Islamic month names', async () => {
  const Real = Intl.DateTimeFormat
  class Unnamed extends Real {
    format(d?: Date | number) {
      const parts = Real.prototype.formatToParts.call(this, d)
      return parts.map((p) => p.value).join('').replace('Ramadan', 'M09')
    }
  }
  vi.stubGlobal('Intl', { DateTimeFormat: Unnamed })
  vi.resetModules()
  const hijri = await import('./hijri')
  expect(hijri.hijriDate(day('2026-02-18'))).toBe('1 Ramadan 1447')
  expect(hijri.daysToRamadan(day('2026-02-17'))).toBe(1)
})

it('gives nothing, and does not fail, when the browser has no Islamic calendar', () => {
  const resolved = Intl.DateTimeFormat.prototype.resolvedOptions
  vi.spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions').mockImplementation(function (this: Intl.DateTimeFormat) {
    return { ...resolved.call(this), calendar: 'gregory' }
  })
  expect(hijriDate(day('2026-02-18'))).toBeUndefined()
  expect(daysToRamadan(day('2026-02-17'))).toBeUndefined()
})
