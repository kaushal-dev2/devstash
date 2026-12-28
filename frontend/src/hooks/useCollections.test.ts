import { renderHook, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { apiGet } from '@/api/client'
import { useSidebarCollections } from '@/hooks/useCollections'
import { MOCK_SIDEBAR_COLLECTIONS } from '@/lib/mockData'
import { createQueryWrapper } from '@/test/utils'

vi.mock('@/api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/api/client')>()),
  apiGet: vi.fn(),
}))

const apiGetMock = vi.mocked(apiGet)

afterEach(() => {
  apiGetMock.mockReset()
})

describe('useSidebarCollections', () => {
  it('fetches the sidebar collections from /api/collections/sidebar/', async () => {
    apiGetMock.mockResolvedValue(MOCK_SIDEBAR_COLLECTIONS)

    const { result } = renderHook(() => useSidebarCollections(), { wrapper: createQueryWrapper() })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(apiGetMock).toHaveBeenCalledWith('/api/collections/sidebar/')
    expect(result.current.data).toEqual(MOCK_SIDEBAR_COLLECTIONS)
  })
})
