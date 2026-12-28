import { QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { ApiError, apiDelete, apiGet, apiPost } from '@/api/client'
import { queryKeys } from '@/api/queryKeys'
import { useSession, useSignIn, useSignOut, useSignUp } from '@/hooks/useAuth'
import { NO_SESSION, SESSION_URL } from '@/test/apiMocks'
import { createTestQueryClient } from '@/test/utils'
import type { AuthResponse } from '@/types/auth'

vi.mock('@/api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/api/client')>()),
  apiGet: vi.fn(),
  apiPost: vi.fn(),
  apiDelete: vi.fn(),
}))

const USER = { id: 7, display: 'ana@example.com', email: 'ana@example.com', has_usable_password: true }
const SIGNED_IN: AuthResponse = { status: 200, data: { user: USER }, meta: { is_authenticated: true } }

function setup() {
  const client = createTestQueryClient()
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  return { client, wrapper }
}

afterEach(() => {
  vi.mocked(apiGet).mockReset()
  vi.mocked(apiPost).mockReset()
  vi.mocked(apiDelete).mockReset()
})

describe('useSession', () => {
  it('returns the user when signed in', async () => {
    vi.mocked(apiGet).mockResolvedValue(SIGNED_IN)

    const { result } = renderHook(() => useSession(), setup())

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(apiGet).toHaveBeenCalledWith(SESSION_URL)
    expect(result.current.data).toEqual(USER)
  })

  it('returns null, not an error, when allauth answers 401', async () => {
    vi.mocked(apiGet).mockRejectedValue(NO_SESSION)

    const { result } = renderHook(() => useSession(), setup())

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data).toBeNull()
  })

  it('reports other failures as errors', async () => {
    vi.mocked(apiGet).mockRejectedValue(new ApiError('down', { status: 503 }))

    const { result } = renderHook(() => useSession(), setup())

    await waitFor(() => expect(result.current.isError).toBe(true))
  })
})

describe('useSignIn and useSignUp', () => {
  it.each([
    ['useSignIn', useSignIn, '/_allauth/browser/v1/auth/login'],
    ['useSignUp', useSignUp, '/_allauth/browser/v1/auth/signup'],
  ])('%s posts the form and stores the user as the session', async (_, hook, url) => {
    vi.mocked(apiPost).mockResolvedValue(SIGNED_IN)
    const { client, wrapper } = setup()
    const { result } = renderHook(() => hook(), { wrapper })

    await act(() => result.current.mutateAsync({ email: 'ana@example.com', password: 'pw' }))

    expect(apiPost).toHaveBeenCalledWith(url, { email: 'ana@example.com', password: 'pw' })
    expect(client.getQueryData(queryKeys.auth.session)).toEqual(USER)
  })

  it.each([
    ['useSignIn', useSignIn],
    ['useSignUp', useSignUp],
  ])("%s forgets data cached for a previous user", async (_, hook) => {
    vi.mocked(apiPost).mockResolvedValue(SIGNED_IN)
    const { client, wrapper } = setup()
    client.setQueryData(queryKeys.dashboard, { stats: 'previous user data' })
    const { result } = renderHook(() => hook(), { wrapper })

    await act(() => result.current.mutateAsync({ email: 'ana@example.com', password: 'pw' }))

    expect(client.getQueryData(queryKeys.dashboard)).toBeUndefined()
    expect(client.getQueryData(queryKeys.auth.session)).toEqual(USER)
  })
})

describe('useSignOut', () => {
  it("treats allauth's 401 as success and forgets every cached query", async () => {
    vi.mocked(apiDelete).mockRejectedValue(NO_SESSION)
    const { client, wrapper } = setup()
    client.setQueryData(queryKeys.dashboard, { stats: 'old user data' })
    client.setQueryData(queryKeys.auth.session, USER)
    const { result } = renderHook(() => useSignOut(), { wrapper })

    await act(() => result.current.mutateAsync())

    expect(apiDelete).toHaveBeenCalledWith(SESSION_URL)
    expect(client.getQueryData(queryKeys.dashboard)).toBeUndefined()
    expect(client.getQueryData(queryKeys.auth.session)).toBeNull()
  })

  it('fails on other errors and keeps the session', async () => {
    vi.mocked(apiDelete).mockRejectedValue(new ApiError('down', { status: 0 }))
    const { client, wrapper } = setup()
    client.setQueryData(queryKeys.auth.session, USER)
    const { result } = renderHook(() => useSignOut(), { wrapper })

    await act(() => result.current.mutateAsync().catch(() => undefined))

    expect(client.getQueryData(queryKeys.auth.session)).toEqual(USER)
  })
})
