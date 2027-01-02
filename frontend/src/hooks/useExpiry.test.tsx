import { QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { queryKeys } from '@/api/queryKeys'
import { useMinutesLeft } from '@/hooks/useExpiry'
import { createTestQueryClient } from '@/test/utils'

const MINUTE = 60_000
const NOW = Date.parse('2027-01-02T10:00:00Z')

beforeEach(() => {
  vi.useFakeTimers({ now: NOW })
})

afterEach(() => {
  vi.useRealTimers()
})

function renderMinutes(msLeft: number) {
  const client = createTestQueryClient()
  const invalidate = vi.spyOn(client, 'invalidateQueries').mockResolvedValue()
  const view = renderHook(() => useMinutesLeft(new Date(NOW + msLeft).toISOString()), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    ),
  })
  /** How many times the item lists were asked for again. */
  const refetches = () =>
    invalidate.mock.calls.filter(([filters]) => filters?.queryKey === queryKeys.items.lists).length
  return { ...view, refetches }
}

function advance(ms: number) {
  act(() => vi.advanceTimersByTime(ms))
}

describe('useMinutesLeft', () => {
  it('counts down as each minute passes, without refetching', () => {
    const { result, refetches } = renderMinutes(2 * MINUTE + 30_000)
    expect(result.current).toBe(2)

    advance(30_001)
    expect(result.current).toBe(1)
    advance(MINUTE)
    expect(result.current).toBe(0)
    expect(refetches()).toBe(0)
  })

  it('refetches once, just after the expiry', () => {
    const { refetches } = renderMinutes(30_000)

    advance(31_000)
    expect(refetches()).toBe(0)
    advance(1_000)
    expect(refetches()).toBe(1)
  })

  it('asks only once a minute while the server still returns the item', () => {
    const { result, refetches } = renderMinutes(0)

    advance(2_000)
    expect(refetches()).toBe(1)
    advance(3 * MINUTE)
    expect(refetches()).toBe(4)
    expect(result.current).toBe(0)
  })

  it('stops when it leaves the screen', () => {
    const { unmount, refetches } = renderMinutes(30_000)

    unmount()
    advance(5 * MINUTE)

    expect(refetches()).toBe(0)
  })
})
