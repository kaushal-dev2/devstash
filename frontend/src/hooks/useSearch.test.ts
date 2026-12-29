import { renderHook, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { apiGet } from '@/api/client'
import { useSearch } from '@/hooks/useSearch'
import { createQueryWrapper } from '@/test/utils'

vi.mock('@/api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/api/client')>()),
  apiGet: vi.fn(),
}))

const apiGetMock = vi.mocked(apiGet)
const EMPTY = { items: [], collections: [] }

afterEach(() => {
  apiGetMock.mockReset()
})

describe('useSearch', () => {
  it('asks the server with the trimmed, encoded query', async () => {
    apiGetMock.mockResolvedValue(EMPTY)

    const { result } = renderHook(() => useSearch('  c# & go '), {
      wrapper: createQueryWrapper(),
    })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(apiGetMock).toHaveBeenCalledWith('/api/search/?q=c%23%20%26%20go')
  })

  it('waits for 2 characters', () => {
    const { result } = renderHook(() => useSearch(' a '), { wrapper: createQueryWrapper() })

    expect(result.current.fetchStatus).toBe('idle')
    expect(apiGetMock).not.toHaveBeenCalled()
  })

  it('keeps the last results while the next ones load', async () => {
    const first = { items: [], collections: [{ id: 'c1', name: 'Hooks', item_count: 0 }] }
    apiGetMock.mockResolvedValueOnce(first).mockReturnValueOnce(new Promise(() => {}))

    const { result, rerender } = renderHook(({ q }) => useSearch(q), {
      wrapper: createQueryWrapper(),
      initialProps: { q: 'ho' },
    })
    await waitFor(() => expect(result.current.data).toEqual(first))

    rerender({ q: 'hoo' })

    await waitFor(() => expect(apiGetMock).toHaveBeenCalledTimes(2))
    expect(result.current.data).toEqual(first)
  })
})
