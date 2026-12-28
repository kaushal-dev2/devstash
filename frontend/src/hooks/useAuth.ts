import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect } from 'react'

import { ApiError, apiDelete, apiGet, apiPost } from '@/api/client'
import { queryKeys } from '@/api/queryKeys'
import type {
  AuthConfig,
  AuthFlow,
  AuthResponse,
  AuthResult,
  ForgotPasswordInput,
  GitHubReturn,
  ResetKeyInfo,
  ResetPasswordInput,
  SessionUser,
  SignInInput,
  SignUpInput,
  VerifyEmailInfo,
  VerifyEmailResult,
} from '@/types/auth'

const AUTH_URL = '/_allauth/browser/v1/auth'
const SESSION_URL = `${AUTH_URL}/session`

/** allauth answers 401 for "not signed in": a normal state, not an error. */
function isSignedOut(error: unknown): boolean {
  return error instanceof ApiError && error.status === 401
}

async function fetchSession(): Promise<SessionUser | null> {
  try {
    const response = await apiGet<AuthResponse>(SESSION_URL)
    return response.data.user
  } catch (error) {
    if (isSignedOut(error)) return null
    throw error
  }
}

/**
 * The signed-in user, or null when signed out. The first call also gives the
 * browser its csrftoken cookie, which every POST needs.
 */
export function useSession() {
  return useQuery({ queryKey: queryKeys.auth.session, queryFn: fetchSession })
}

function isFlow(value: unknown): value is AuthFlow {
  return typeof value === 'object' && value !== null && 'id' in value
}

/**
 * The flow allauth is waiting for, from a 401's body: `verify_email` when the
 * email must be confirmed first, `provider_signup` when GitHub gave no usable
 * email. That's a step, not a failure. The body is untyped JSON, so it's
 * checked piece by piece.
 */
function pendingFlowId(error: unknown): string | undefined {
  if (!(error instanceof ApiError) || error.status !== 401) return undefined
  const body = error.data
  if (typeof body !== 'object' || body === null || !('data' in body)) return undefined
  const data = body.data
  if (typeof data !== 'object' || data === null || !('flows' in data)) return undefined
  const flows = data.flows
  if (!Array.isArray(flows)) return undefined
  return flows.find((flow): flow is AuthFlow => isFlow(flow) && flow.is_pending === true)?.id
}

export function isEmailVerificationPending(error: unknown): boolean {
  return pendingFlowId(error) === 'verify_email'
}

/**
 * Store a newly signed-in user as the session. Everything else cached may
 * belong to a previous user whose session ended without Sign out (it expired,
 * say), so it goes. The session query itself stays: the page that is watching
 * it must see the new user to redirect.
 */
function useStoreSignedInUser() {
  const queryClient = useQueryClient()
  return useCallback(
    (user: SessionUser) => {
      queryClient.removeQueries({
        predicate: (query) => query.queryKey[0] !== queryKeys.auth.session[0],
      })
      queryClient.setQueryData(queryKeys.auth.session, user)
    },
    [queryClient],
  )
}

/** Sign-in and sign-up answer with the user, or ask for the email to be confirmed. */
function useAuthMutation<TInput>(path: string) {
  const storeSignedInUser = useStoreSignedInUser()
  return useMutation({
    mutationFn: async (input: TInput): Promise<AuthResult> => {
      try {
        const response = await apiPost<AuthResponse>(`${AUTH_URL}/${path}`, input)
        return { kind: 'signed_in', user: response.data.user }
      } catch (error) {
        if (isEmailVerificationPending(error)) return { kind: 'verify_email' }
        throw error
      }
    },
    onSuccess: (result) => {
      if (result.kind === 'signed_in') storeSignedInUser(result.user)
    },
  })
}

export function useSignIn() {
  return useAuthMutation<SignInInput>('login')
}

export function useSignUp() {
  return useAuthMutation<SignUpInput>('signup')
}

/** Sign out, then forget every cached query so the next user sees none of it. */
export function useSignOut() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async () => {
      try {
        await apiDelete(SESSION_URL)
      } catch (error) {
        // Success: allauth answers 401 because the session is now signed out.
        if (!isSignedOut(error)) throw error
      }
    },
    onSuccess: () => {
      queryClient.clear()
      queryClient.setQueryData(queryKeys.auth.session, null)
    },
  })
}

const VERIFY_EMAIL_URL = `${AUTH_URL}/email/verify`

/** Check an email link's key before confirming it: 400 means bad or expired. */
export function useEmailVerificationKey(key: string) {
  return useQuery({
    queryKey: queryKeys.auth.verifyEmail(key),
    queryFn: () =>
      apiGet<VerifyEmailInfo>(VERIFY_EMAIL_URL, { 'X-Email-Verification-Key': key }),
  })
}

/**
 * Confirm the email. allauth signs in only the browser that started the
 * sign-up or sign-in (200); anywhere else it confirms and answers 401.
 */
export function useVerifyEmail() {
  const storeSignedInUser = useStoreSignedInUser()
  return useMutation({
    mutationFn: async (key: string): Promise<VerifyEmailResult> => {
      try {
        const response = await apiPost<AuthResponse>(VERIFY_EMAIL_URL, { key })
        return { kind: 'signed_in', user: response.data.user }
      } catch (error) {
        if (isSignedOut(error)) return { kind: 'sign_in' }
        throw error
      }
    },
    onSuccess: (result) => {
      if (result.kind === 'signed_in') storeSignedInUser(result.user)
    },
  })
}

const RESET_URL = `${AUTH_URL}/password/reset`

/** Ask for a reset link. allauth answers the same whether or not the account exists. */
export function useRequestPasswordReset() {
  return useMutation({
    mutationFn: (input: ForgotPasswordInput) =>
      apiPost<unknown>(`${AUTH_URL}/password/request`, input),
  })
}

/** Check a reset link's key before showing the form: 400 means bad or expired. */
export function usePasswordResetKey(key: string) {
  return useQuery({
    queryKey: queryKeys.auth.resetKey(key),
    queryFn: () => apiGet<ResetKeyInfo>(RESET_URL, { 'X-Password-Reset-Key': key }),
  })
}

/** Set the new password. allauth answers 401: done, and you stay signed out. */
export function useResetPassword() {
  return useMutation({
    mutationFn: async (input: ResetPasswordInput) => {
      try {
        await apiPost(RESET_URL, input)
      } catch (error) {
        if (!isSignedOut(error)) throw error
      }
    },
  })
}

/** Whether allauth offers GitHub: it lists it only when the server has its keys. */
export function useGitHubAvailable(): boolean {
  const config = useQuery({
    queryKey: queryKeys.auth.config,
    queryFn: () => apiGet<AuthConfig>('/_allauth/browser/v1/config'),
    staleTime: Infinity, // the server's keys don't change while the page is open
  })
  const providers = config.data?.data.socialaccount?.providers ?? []
  return providers.some(
    (provider) => provider.id === 'github' && provider.flows.includes('provider_redirect'),
  )
}

async function fetchGitHubReturn(): Promise<GitHubReturn> {
  try {
    const response = await apiGet<AuthResponse>(SESSION_URL)
    return { kind: 'signed_in', user: response.data.user }
  } catch (error) {
    const pending = pendingFlowId(error)
    if (pending === 'verify_email' || pending === 'provider_signup') return { kind: pending }
    if (isSignedOut(error)) return { kind: 'signed_out' }
    throw error
  }
}

/**
 * Where GitHub sign-in ended, for /auth/callback. useSession turns every 401
 * into "signed out", which would lose the pending flows, so this reads the
 * session itself. A signed-in user is then stored as the session, as after a
 * password sign-in (outside the query function, which only fetches).
 */
export function useGitHubReturn() {
  const storeSignedInUser = useStoreSignedInUser()
  const result = useQuery({
    queryKey: queryKeys.auth.githubReturn,
    queryFn: fetchGitHubReturn,
    gcTime: 0, // each visit reads the session afresh
  })
  const signedInUser = result.data?.kind === 'signed_in' ? result.data.user : null
  useEffect(() => {
    if (signedInUser) storeSignedInUser(signedInUser)
  }, [signedInUser, storeSignedInUser])
  return result
}
