import { expect, it } from 'vitest'
import { daysToRamadan, hijriDate } from './hijri'

const day = (s: string) => new Date(`${s}T12:00:00`)

it.each([
  ['2025-03-01', '1 Ramadan 1446'],
  ['2026-02-18', '1 Ramadan 1447'],
])('%s is %s', (date, hijri) => {
  expect(hijriDate(day(date))).toBe(hijri)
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
