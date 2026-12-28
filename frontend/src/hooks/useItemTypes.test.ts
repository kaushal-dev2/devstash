import { renderHook, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { apiGet } from '@/api/client'
import { useItemTypes } from '@/hooks/useItemTypes'
import { MOCK_ITEM_TYPES } from '@/lib/mockData'
import { createQueryWrapper } from '@/test/utils'

vi.mock('@/api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/api/client')>()),
  apiGet: vi.fn(),
}))

const apiGetMock = vi.mocked(apiGet)

afterEach(() => {
  apiGetMock.mockReset()
})

describe('useItemTypes', () => {
  it('fetches the item types with counts from /api/item-types/', async () => {
    apiGetMock.mockResolvedValue(MOCK_ITEM_TYPES)

    const { result } = renderHook(() => useItemTypes(), { wrapper: createQueryWrapper() })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(apiGetMock).toHaveBeenCalledWith('/api/item-types/')
    expect(result.current.data).toEqual(MOCK_ITEM_TYPES)
  })
})
