import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { ApiError, apiDelete, apiGet, apiPost } from '@/api/client'
import { queryKeys } from '@/api/queryKeys'
import type {
  AuthFlow,
  AuthResponse,
  AuthResult,
  ForgotPasswordInput,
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
 * allauth answers 401 with a pending `verify_email` flow when the email must be
 * confirmed first. That's a step, not a failure. The body is untyped JSON, so
 * it's checked piece by piece.
 */
export function isEmailVerificationPending(error: unknown): boolean {
  if (!(error instanceof ApiError) || error.status !== 401) return false
  const body = error.data
  if (typeof body !== 'object' || body === null || !('data' in body)) return false
  const data = body.data
  if (typeof data !== 'object' || data === null || !('flows' in data)) return false
  const flows = data.flows
  return (
    Array.isArray(flows) &&
    flows.some((flow) => isFlow(flow) && flow.id === 'verify_email' && flow.is_pending)
  )
}

/**
 * Store a newly signed-in user as the session. Everything else cached may
 * belong to a previous user whose session ended without Sign out (it expired,
 * say), so it goes. The session query itself stays: the page that is watching
 * it must see the new user to redirect.
 */
function useStoreSignedInUser() {
  const queryClient = useQueryClient()
  return (user: SessionUser) => {
    queryClient.removeQueries({
      predicate: (query) => query.queryKey[0] !== queryKeys.auth.session[0],
    })
    queryClient.setQueryData(queryKeys.auth.session, user)
  }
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
