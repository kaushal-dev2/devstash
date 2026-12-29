import { QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { ApiError, apiPost } from '@/api/client'
import { useToggleCollectionFavorite } from '@/hooks/useCollections'
import { useToggleItemFavorite, useToggleItemPin } from '@/hooks/useItems'
import { createTestQueryClient } from '@/test/utils'

vi.mock('@/api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/api/client')>()),
  apiPost: vi.fn(),
}))

afterEach(() => {
  vi.mocked(apiPost).mockReset()
})

function setup(key: string[], cached: object) {
  const client = createTestQueryClient()
  client.setQueryData(key, cached)
  const invalidate = vi.spyOn(client, 'invalidateQueries')
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  return { client, wrapper, invalidate }
}

function invalidated(invalidate: { mock: { calls: unknown[][] } }): unknown[] {
  return invalidate.mock.calls.map(([filters]) => (filters as { queryKey: unknown }).queryKey)
}

describe('item toggles', () => {
  it('flip the cached flag before the server answers, then keep its value', async () => {
    let answer: (value: unknown) => void = () => {}
    vi.mocked(apiPost).mockImplementation(() => new Promise((resolve) => (answer = resolve)))
    const key = ['items', 'detail', 'item-1']
    const { client, wrapper, invalidate } = setup(key, { id: 'item-1', is_pinned: false })
    const { result } = renderHook(() => useToggleItemPin('item-1'), { wrapper })

    act(() => result.current.mutate())

    await waitFor(() => expect(client.getQueryData(key)).toEqual({ id: 'item-1', is_pinned: true }))
    expect(apiPost).toHaveBeenCalledWith('/api/items/item-1/toggle-pin/')
    await act(async () => answer({ is_pinned: true }))
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data).toBe(true)
    expect(client.getQueryData(key)).toEqual({ id: 'item-1', is_pinned: true })
    expect(invalidated(invalidate)).toEqual([['items', 'list'], ['dashboard'], ['favorites']])
  })

  it('put the old value back when the request fails', async () => {
    vi.mocked(apiPost).mockRejectedValue(new ApiError('Not found', { status: 404 }))
    const key = ['items', 'detail', 'item-1']
    const { client, wrapper } = setup(key, { id: 'item-1', is_favorite: true })
    const { result } = renderHook(() => useToggleItemFavorite('item-1'), { wrapper })

    act(() => result.current.mutate())

    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(apiPost).toHaveBeenCalledWith('/api/items/item-1/toggle-favorite/')
    expect(client.getQueryData(key)).toEqual({ id: 'item-1', is_favorite: true })
  })

  it('run two quick clicks one after the other', async () => {
    const answers: ((value: unknown) => void)[] = []
    vi.mocked(apiPost).mockImplementation(() => new Promise((resolve) => answers.push(resolve)))
    const key = ['items', 'detail', 'item-1']
    const { client, wrapper } = setup(key, { id: 'item-1', is_favorite: false })
    const { result } = renderHook(() => useToggleItemFavorite('item-1'), { wrapper })

    act(() => {
      result.current.mutate()
      result.current.mutate()
    })

    await waitFor(() => expect(answers).toHaveLength(1))
    await act(async () => answers[0]({ is_favorite: true }))
    await waitFor(() => expect(answers).toHaveLength(2))
    await act(async () => answers[1]({ is_favorite: false }))
    await waitFor(() =>
      expect(client.getQueryData(key)).toEqual({ id: 'item-1', is_favorite: false }),
    )
  })
})

describe('useToggleCollectionFavorite', () => {
  it('flips the collection and refreshes collections, the dashboard and favorites', async () => {
    vi.mocked(apiPost).mockResolvedValue({ is_favorite: true })
    const key = ['collections', 'detail', 'col-1']
    const { client, wrapper, invalidate } = setup(key, { id: 'col-1', is_favorite: false })
    const { result } = renderHook(() => useToggleCollectionFavorite('col-1'), { wrapper })

    act(() => result.current.mutate())

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(apiPost).toHaveBeenCalledWith('/api/collections/col-1/toggle-favorite/')
    expect(client.getQueryData(key)).toEqual({ id: 'col-1', is_favorite: true })
    expect(invalidated(invalidate)).toEqual([['collections'], ['dashboard'], ['favorites']])
  })
})
