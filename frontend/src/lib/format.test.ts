import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { formatLongDate, formatPaise, formatRelativeDate } from '@/lib/format'

// Midday, so a few hours either way never crosses a date line.
const NOW = new Date('2026-12-28T12:00:00')
const DAY_MS = 24 * 60 * 60 * 1000

function daysBefore(days: number): Date {
  return new Date(NOW.getTime() - days * DAY_MS)
}

describe('formatRelativeDate', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(NOW)
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('says "Today" within the last 24 hours', () => {
    expect(formatRelativeDate(daysBefore(0))).toBe('Today')
    expect(formatRelativeDate(new Date(NOW.getTime() - 5 * 60 * 60 * 1000))).toBe('Today')
  })

  it('says "Yesterday" one day back', () => {
    expect(formatRelativeDate(daysBefore(1))).toBe('Yesterday')
  })

  it('counts days within a week', () => {
    expect(formatRelativeDate(daysBefore(3))).toBe('3 days ago')
    expect(formatRelativeDate(daysBefore(6))).toBe('6 days ago')
  })

  it('counts weeks within 30 days', () => {
    expect(formatRelativeDate(daysBefore(7))).toBe('1 week ago')
    expect(formatRelativeDate(daysBefore(15))).toBe('2 weeks ago')
    expect(formatRelativeDate(daysBefore(29))).toBe('4 weeks ago')
  })

  it('shows a short Indian-English date without the year within a year', () => {
    expect(formatRelativeDate(new Date('2026-11-14T12:00:00'))).toBe('14 Nov')
  })

  it('adds the year once the date is over a year old', () => {
    expect(formatRelativeDate(new Date('2025-06-01T12:00:00'))).toBe('1 Jun 2025')
  })

  it('accepts an ISO 8601 string, as the API sends', () => {
    expect(formatRelativeDate(daysBefore(1).toISOString())).toBe('Yesterday')
  })
})

describe('formatPaise', () => {
  it.each([
    [100_000, '₹1,000'],
    [0, '₹0'],
    [49_950, '₹499.50'],
    [1_234_567_00, '₹12,34,567'],
  ])('writes %i paise as %s', (paise, expected) => {
    expect(formatPaise(paise)).toBe(expected)
  })
})

describe('formatLongDate', () => {
  it('writes the day, the full month and the year', () => {
    expect(formatLongDate('2026-01-15T10:00:00Z')).toBe('15 January 2026')
  })
})
