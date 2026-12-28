import { renderHook, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { ApiError, apiGet } from '@/api/client'
import { toApiState, useHealth } from '@/hooks/useHealth'
import { createQueryWrapper } from '@/test/utils'

vi.mock('@/api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/api/client')>()),
  apiGet: vi.fn(),
}))

const apiGetMock = vi.mocked(apiGet)

afterEach(() => {
  apiGetMock.mockReset()
})

describe('toApiState', () => {
  it.each([
    {
      name: 'ok when the API answers ok',
      data: { status: 'ok', database: 'ok' } as const,
      error: null,
      expected: 'ok',
    },
    {
      name: 'database unreachable for a 503 that says so',
      data: undefined,
      error: new ApiError('Service unavailable', {
        status: 503,
        data: { status: 'error', database: 'unreachable' },
      }),
      expected: 'database-unreachable',
    },
    {
      name: 'server unreachable for a 503 with another body',
      data: undefined,
      error: new ApiError('Service unavailable', { status: 503 }),
      expected: 'server-unreachable',
    },
    {
      name: 'server unreachable for a proxy 502',
      data: undefined,
      error: new ApiError('Bad Gateway', { status: 502, data: 'Bad Gateway' }),
      expected: 'server-unreachable',
    },
    {
      name: 'server unreachable for a network error',
      data: undefined,
      error: new ApiError("Can't reach the server", { status: 0, code: 'network_error' }),
      expected: 'server-unreachable',
    },
    {
      name: 'checking before any answer',
      data: undefined,
      error: null,
      expected: 'checking',
    },
  ])('returns $name', ({ data, error, expected }) => {
    expect(toApiState(data, error)).toBe(expected)
  })
})

describe('useHealth', () => {
  it('fetches /api/health/', async () => {
    apiGetMock.mockResolvedValue({ status: 'ok', database: 'ok' })

    const { result } = renderHook(() => useHealth(), { wrapper: createQueryWrapper() })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(apiGetMock).toHaveBeenCalledWith('/api/health/')
    expect(result.current.data).toEqual({ status: 'ok', database: 'ok' })
  })
})
