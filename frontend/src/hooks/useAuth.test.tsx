import { QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { ApiError, apiDelete, apiGet, apiPost } from '@/api/client'
import { queryKeys } from '@/api/queryKeys'
import {
  useEmailVerificationKey,
  useGitHubAvailable,
  useGitHubReturn,
  usePasswordResetKey,
  useRequestPasswordReset,
  useResetPassword,
  useSession,
  useSignIn,
  useSignOut,
  useSignUp,
  useVerifyEmail,
} from '@/hooks/useAuth'
import {
  CONFIG_URL,
  EMAIL_VERIFICATION_PENDING,
  GITHUB_CONFIG,
  NO_PROVIDERS_CONFIG,
  NO_SESSION,
  PROVIDER_SIGNUP_PENDING,
  SESSION_URL,
} from '@/test/apiMocks'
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

describe('email verification', () => {
  it.each([
    ['useSignIn', useSignIn],
    ['useSignUp', useSignUp],
  ])('%s turns a pending verification into a result, not an error', async (_, hook) => {
    vi.mocked(apiPost).mockRejectedValue(EMAIL_VERIFICATION_PENDING)
    const { client, wrapper } = setup()
    const { result } = renderHook(() => hook(), { wrapper })

    const outcome = await act(() =>
      result.current.mutateAsync({ email: 'ana@example.com', password: 'pw' }),
    )

    expect(outcome).toEqual({ kind: 'verify_email' })
    expect(client.getQueryData(queryKeys.auth.session)).toBeUndefined()
  })

  it('a plain 401 is still an error', async () => {
    vi.mocked(apiPost).mockRejectedValue(NO_SESSION)
    const { wrapper } = setup()
    const { result } = renderHook(() => useSignIn(), { wrapper })

    await act(() =>
      result.current.mutateAsync({ email: 'a@b.co', password: 'pw' }).catch(() => undefined),
    )

    await waitFor(() => expect(result.current.isError).toBe(true))
  })

  it('useEmailVerificationKey sends the key in the header allauth reads', async () => {
    vi.mocked(apiGet).mockResolvedValue({ status: 200, data: { email: 'ana@example.com', user: USER } })

    const { result } = renderHook(() => useEmailVerificationKey('MQ:abc'), setup())

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(apiGet).toHaveBeenCalledWith('/_allauth/browser/v1/auth/email/verify', {
      'X-Email-Verification-Key': 'MQ:abc',
    })
  })

  it('useVerifyEmail stores the user when allauth signs in', async () => {
    vi.mocked(apiPost).mockResolvedValue(SIGNED_IN)
    const { client, wrapper } = setup()
    const { result } = renderHook(() => useVerifyEmail(), { wrapper })

    const outcome = await act(() => result.current.mutateAsync('MQ:abc'))

    expect(apiPost).toHaveBeenCalledWith('/_allauth/browser/v1/auth/email/verify', {
      key: 'MQ:abc',
    })
    expect(outcome).toEqual({ kind: 'signed_in', user: USER })
    expect(client.getQueryData(queryKeys.auth.session)).toEqual(USER)
  })

  it('useVerifyEmail says "sign in" when confirmed in another browser', async () => {
    vi.mocked(apiPost).mockRejectedValue(NO_SESSION)
    const { client, wrapper } = setup()
    const { result } = renderHook(() => useVerifyEmail(), { wrapper })

    const outcome = await act(() => result.current.mutateAsync('MQ:abc'))

    expect(outcome).toEqual({ kind: 'sign_in' })
    expect(client.getQueryData(queryKeys.auth.session)).toBeUndefined()
  })
})

describe('password reset', () => {
  it('useRequestPasswordReset posts the email', async () => {
    vi.mocked(apiPost).mockResolvedValue({ status: 200 })
    const { result } = renderHook(() => useRequestPasswordReset(), setup())

    await act(() => result.current.mutateAsync({ email: 'ana@example.com' }))

    expect(apiPost).toHaveBeenCalledWith('/_allauth/browser/v1/auth/password/request', {
      email: 'ana@example.com',
    })
  })

  it('usePasswordResetKey sends the key in the header allauth reads', async () => {
    vi.mocked(apiGet).mockResolvedValue({ status: 200, data: { user: USER } })

    const { result } = renderHook(() => usePasswordResetKey('2-abc'), setup())

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(apiGet).toHaveBeenCalledWith('/_allauth/browser/v1/auth/password/reset', {
      'X-Password-Reset-Key': '2-abc',
    })
  })

  it("useResetPassword treats allauth's 401 as done", async () => {
    vi.mocked(apiPost).mockRejectedValue(NO_SESSION)
    const { result } = renderHook(() => useResetPassword(), setup())

    await act(() => result.current.mutateAsync({ key: '2-abc', password: 'new-pw' }))

    expect(apiPost).toHaveBeenCalledWith('/_allauth/browser/v1/auth/password/reset', {
      key: '2-abc',
      password: 'new-pw',
    })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
  })

  it('useResetPassword fails on a 400', async () => {
    vi.mocked(apiPost).mockRejectedValue(new ApiError('x', { status: 400 }))
    const { result } = renderHook(() => useResetPassword(), setup())

    await act(() =>
      result.current.mutateAsync({ key: 'k', password: 'p' }).catch(() => undefined),
    )

    await waitFor(() => expect(result.current.isError).toBe(true))
  })
})

describe('GitHub', () => {
  it('useGitHubAvailable is true when allauth lists GitHub', async () => {
    vi.mocked(apiGet).mockResolvedValue(GITHUB_CONFIG)

    const { result } = renderHook(() => useGitHubAvailable(), setup())

    await waitFor(() => expect(result.current).toBe(true))
    expect(apiGet).toHaveBeenCalledWith(CONFIG_URL)
  })

  it('useGitHubAvailable is false without providers, or if config fails', async () => {
    vi.mocked(apiGet).mockResolvedValueOnce(NO_PROVIDERS_CONFIG)
    const listed = renderHook(() => useGitHubAvailable(), setup())
    vi.mocked(apiGet).mockRejectedValueOnce(new ApiError('x', { status: 500 }))
    const failed = renderHook(() => useGitHubAvailable(), setup())

    await waitFor(() => expect(apiGet).toHaveBeenCalledTimes(2))
    await act(() => new Promise((resolve) => setTimeout(resolve, 0)))
    expect(listed.result.current).toBe(false)
    expect(failed.result.current).toBe(false)
  })

  it('useGitHubReturn stores a signed-in user as the session', async () => {
    vi.mocked(apiGet).mockResolvedValue(SIGNED_IN)
    const { client, wrapper } = setup()

    const { result } = renderHook(() => useGitHubReturn(), { wrapper })

    await waitFor(() => expect(result.current.data).toEqual({ kind: 'signed_in', user: USER }))
    expect(apiGet).toHaveBeenCalledWith(SESSION_URL)
    expect(client.getQueryData(queryKeys.auth.session)).toEqual(USER)
  })

  it.each([
    ['verify_email', EMAIL_VERIFICATION_PENDING],
    ['provider_signup', PROVIDER_SIGNUP_PENDING],
    ['signed_out', NO_SESSION],
  ] as const)('useGitHubReturn reads a 401 as %s', async (kind, error) => {
    vi.mocked(apiGet).mockRejectedValue(error)

    const { result } = renderHook(() => useGitHubReturn(), setup())

    await waitFor(() => expect(result.current.data).toEqual({ kind }))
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
