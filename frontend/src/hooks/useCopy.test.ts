import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { useCopy } from '@/hooks/useCopy'

let writeText: ReturnType<typeof vi.fn>

beforeEach(() => {
  writeText = vi.fn().mockResolvedValue(undefined)
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
})

afterEach(() => {
  Reflect.deleteProperty(navigator, 'clipboard')
  vi.useRealTimers()
})

describe('useCopy', () => {
  it('copies the text and reports it for 2 seconds', async () => {
    vi.useFakeTimers()
    const { result } = renderHook(() => useCopy())

    await act(() => result.current.copy('npm run dev'))

    expect(writeText).toHaveBeenCalledWith('npm run dev')
    expect(result.current.copied).toBe(true)
    act(() => {
      vi.advanceTimersByTime(2000)
    })
    expect(result.current.copied).toBe(false)
  })

  it('stays as it was when copying fails', async () => {
    writeText.mockRejectedValue(new Error('denied'))
    const { result } = renderHook(() => useCopy())

    await act(() => result.current.copy('npm run dev'))

    expect(result.current.copied).toBe(false)
  })
})
