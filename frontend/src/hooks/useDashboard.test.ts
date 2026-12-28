import { renderHook, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { apiGet } from '@/api/client'
import { useDashboard } from '@/hooks/useDashboard'
import { MOCK_DASHBOARD } from '@/lib/mockData'
import { createQueryWrapper } from '@/test/utils'

vi.mock('@/api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/api/client')>()),
  apiGet: vi.fn(),
}))

const apiGetMock = vi.mocked(apiGet)

afterEach(() => {
  apiGetMock.mockReset()
})

describe('useDashboard', () => {
  it('fetches the dashboard from /api/dashboard/', async () => {
    apiGetMock.mockResolvedValue(MOCK_DASHBOARD)

    const { result } = renderHook(() => useDashboard(), { wrapper: createQueryWrapper() })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(apiGetMock).toHaveBeenCalledWith('/api/dashboard/')
    expect(result.current.data).toEqual(MOCK_DASHBOARD)
  })
})
