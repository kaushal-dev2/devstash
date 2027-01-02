import { QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { apiDelete, apiGet, apiPatch, apiPost } from '@/api/client'
import { itemsUrl, useCreateItem, useDeleteItem, useItem, useItems, useUpdateItem } from '@/hooks/useItems'
import { MOCK_DASHBOARD } from '@/lib/mockData'
import { createQueryWrapper, createTestQueryClient } from '@/test/utils'
import type { PaginatedItems } from '@/types/item'

vi.mock('@/api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/api/client')>()),
  apiGet: vi.fn(),
  apiPost: vi.fn(),
  apiPatch: vi.fn(),
  apiDelete: vi.fn(),
}))

const apiGetMock = vi.mocked(apiGet)

const PAGE: PaginatedItems = {
  count: 1,
  total_pages: 1,
  next: null,
  previous: null,
  results: MOCK_DASHBOARD.recent_items.slice(0, 1),
}

afterEach(() => {
  apiGetMock.mockReset()
})

describe('itemsUrl', () => {
  it('leaves page out for page 1', () => {
    expect(itemsUrl('snippet', 1)).toBe('/api/items/?type=snippet')
  })

  it('adds page from page 2', () => {
    expect(itemsUrl('snippet', 2)).toBe('/api/items/?type=snippet&page=2')
  })
})

describe('useItems', () => {
  it("fetches one page of a type's items", async () => {
    apiGetMock.mockResolvedValue(PAGE)

    const { result } = renderHook(() => useItems('note', 3), { wrapper: createQueryWrapper() })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(apiGetMock).toHaveBeenCalledWith('/api/items/?type=note&page=3')
    expect(result.current.data).toEqual(PAGE)
  })

  it('keeps the last page while the next page of the same type loads', async () => {
    apiGetMock.mockResolvedValueOnce(PAGE).mockReturnValue(new Promise(() => {}))
    const { result, rerender } = renderHook(({ type, page }) => useItems(type, page), {
      wrapper: createQueryWrapper(),
      initialProps: { type: 'snippet', page: 1 },
    })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    rerender({ type: 'snippet', page: 2 })

    expect(result.current.data).toEqual(PAGE)
    expect(result.current.isPlaceholderData).toBe(true)
  })

  it("never shows one type's items while another type loads", async () => {
    apiGetMock.mockResolvedValueOnce(PAGE).mockReturnValue(new Promise(() => {}))
    const { result, rerender } = renderHook(({ type, page }) => useItems(type, page), {
      wrapper: createQueryWrapper(),
      initialProps: { type: 'snippet', page: 1 },
    })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    rerender({ type: 'note', page: 1 })

    expect(result.current.data).toBeUndefined()
    expect(result.current.isPending).toBe(true)
  })
})

describe('useItem', () => {
  it('fetches one item in full', async () => {
    const detail = { ...PAGE.results[0], content_type: 'TEXT', language: '', collections: [], created_at: PAGE.results[0].updated_at }
    apiGetMock.mockResolvedValue(detail)

    const { result } = renderHook(() => useItem('abc'), { wrapper: createQueryWrapper() })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(apiGetMock).toHaveBeenCalledWith('/api/items/abc/')
    expect(result.current.data).toEqual(detail)
  })

  it('fetches nothing without an id', () => {
    renderHook(() => useItem(null), { wrapper: createQueryWrapper() })

    expect(apiGetMock).not.toHaveBeenCalled()
  })
})

describe('useCreateItem', () => {
  it('posts the item, then refreshes item lists, the dashboard, type counts and usage', async () => {
    vi.mocked(apiPost).mockResolvedValue({ id: 'new' })
    const client = createTestQueryClient()
    const invalidate = vi.spyOn(client, 'invalidateQueries')
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    )
    const { result } = renderHook(() => useCreateItem(), { wrapper })
    const input = {
      type: 'note',
      title: 'Standup',
      description: '',
      content: 'Line one',
      url: '',
      language: '',
      tags: ['work'],
      collection_ids: ['col-1'],
    }

    result.current.mutate(input)

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(apiPost).toHaveBeenCalledWith('/api/items/', input)
    expect(invalidate.mock.calls.map(([filters]) => filters?.queryKey)).toEqual([
      ['items'],
      ['dashboard'],
      ['item-types'],
      ['collections'],
      ['me'],
    ])
    vi.mocked(apiPost).mockReset()
  })
})

function clientWrapper() {
  const client = createTestQueryClient()
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  return { client, wrapper }
}

describe('useUpdateItem', () => {
  it('patches the item, stores the saved item, then refreshes lists and the dashboard', async () => {
    const saved = { id: 'abc', title: 'Renamed' }
    vi.mocked(apiPatch).mockResolvedValue(saved)
    const { client, wrapper } = clientWrapper()
    const invalidate = vi.spyOn(client, 'invalidateQueries')
    const { result } = renderHook(() => useUpdateItem('abc'), { wrapper })

    result.current.mutate({ title: 'Renamed', tags: ['react'] })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(apiPatch).toHaveBeenCalledWith('/api/items/abc/', { title: 'Renamed', tags: ['react'] })
    expect(client.getQueryData(['items', 'detail', 'abc'])).toEqual(saved)
    expect(invalidate.mock.calls.map(([filters]) => filters?.queryKey)).toEqual([
      ['items', 'list'],
      ['dashboard'],
      ['collections'],
    ])
    vi.mocked(apiPatch).mockReset()
  })
})

describe('useDeleteItem', () => {
  it('deletes the item, drops its detail, then refreshes lists, the dashboard, type counts and usage', async () => {
    vi.mocked(apiDelete).mockResolvedValue(undefined)
    const { client, wrapper } = clientWrapper()
    client.setQueryData(['items', 'detail', 'abc'], { id: 'abc' })
    const invalidate = vi.spyOn(client, 'invalidateQueries')
    const { result } = renderHook(() => useDeleteItem(), { wrapper })

    result.current.mutate('abc')

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(apiDelete).toHaveBeenCalledWith('/api/items/abc/')
    expect(client.getQueryData(['items', 'detail', 'abc'])).toBeUndefined()
    expect(invalidate.mock.calls.map(([filters]) => filters?.queryKey)).toEqual([
      ['items', 'list'],
      ['dashboard'],
      ['item-types'],
      ['collections'],
      ['me'],
    ])
    vi.mocked(apiDelete).mockReset()
  })
})
