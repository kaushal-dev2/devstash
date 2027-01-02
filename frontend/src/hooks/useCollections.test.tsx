import { QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { apiDelete, apiGet, apiPatch, apiPost } from '@/api/client'
import {
  useCollection,
  useCollectionOptions,
  useCollections,
  useCreateCollection,
  useDeleteCollection,
  useUpdateCollection,
} from '@/hooks/useCollections'
import { useCollectionItems } from '@/hooks/useItems'
import { collectionsPage, MOCK_COLLECTION } from '@/test/collectionMocks'
import { createQueryWrapper, createTestQueryClient } from '@/test/utils'

vi.mock('@/api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/api/client')>()),
  apiGet: vi.fn(),
  apiPost: vi.fn(),
  apiPatch: vi.fn(),
  apiDelete: vi.fn(),
}))

afterEach(() => {
  vi.mocked(apiGet).mockReset()
  vi.mocked(apiPost).mockReset()
  vi.mocked(apiPatch).mockReset()
  vi.mocked(apiDelete).mockReset()
})

function clientWrapper() {
  const client = createTestQueryClient()
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  return { client, wrapper, invalidate: vi.spyOn(client, 'invalidateQueries') }
}

function invalidated(invalidate: ReturnType<typeof vi.spyOn>): unknown[] {
  return invalidate.mock.calls.map(([filters]) => (filters as { queryKey: unknown }).queryKey)
}

describe('collection queries', () => {
  it.each([
    [() => useCollections(1), '/api/collections/'],
    [() => useCollections(3), '/api/collections/?page=3'],
    [() => useCollection('col-1'), '/api/collections/col-1/'],
    [() => useCollectionOptions(), '/api/collections/options/'],
    [() => useCollectionItems('col-1', 1), '/api/items/?collection=col-1'],
    [() => useCollectionItems('col-1', 2), '/api/items/?collection=col-1&page=2'],
  ])('fetch the right URL (%#)', async (hook, url) => {
    vi.mocked(apiGet).mockResolvedValue(collectionsPage())

    const { result } = renderHook(hook, { wrapper: createQueryWrapper() })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(apiGet).toHaveBeenCalledWith(url)
  })
})

describe('collection mutations', () => {
  it('create posts, then refreshes collections and the dashboard', async () => {
    vi.mocked(apiPost).mockResolvedValue(MOCK_COLLECTION)
    const { wrapper, invalidate } = clientWrapper()
    const { result } = renderHook(() => useCreateCollection(), { wrapper })

    result.current.mutate({ name: 'Go', description: '' })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(apiPost).toHaveBeenCalledWith('/api/collections/', { name: 'Go', description: '' })
    expect(invalidated(invalidate)).toEqual([['collections'], ['dashboard'], ['me']])
  })

  it('update patches, stores the result, and refreshes drawers too', async () => {
    const saved = { ...MOCK_COLLECTION, name: 'Hooks' }
    vi.mocked(apiPatch).mockResolvedValue(saved)
    const { client, wrapper, invalidate } = clientWrapper()
    const { result } = renderHook(() => useUpdateCollection('col-1'), { wrapper })

    result.current.mutate({ name: 'Hooks' })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(apiPatch).toHaveBeenCalledWith('/api/collections/col-1/', { name: 'Hooks' })
    expect(client.getQueryData(['collections', 'detail', 'col-1'])).toEqual(saved)
    expect(invalidated(invalidate)).toEqual([['collections'], ['dashboard'], ['items', 'detail']])
  })

  it('delete drops the page query and refreshes the rest', async () => {
    vi.mocked(apiDelete).mockResolvedValue(undefined)
    const { client, wrapper, invalidate } = clientWrapper()
    client.setQueryData(['collections', 'detail', 'col-1'], MOCK_COLLECTION)
    const { result } = renderHook(() => useDeleteCollection(), { wrapper })

    result.current.mutate('col-1')

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(apiDelete).toHaveBeenCalledWith('/api/collections/col-1/')
    expect(client.getQueryData(['collections', 'detail', 'col-1'])).toBeUndefined()
    expect(invalidated(invalidate)).toEqual([['collections'], ['dashboard'], ['me'], ['items', 'detail']])
  })
})
