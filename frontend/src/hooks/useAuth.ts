import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { ApiError, apiDelete, apiGet, apiPost } from '@/api/client'
import { queryKeys } from '@/api/queryKeys'
import type { AuthResponse, SessionUser, SignInInput, SignUpInput } from '@/types/auth'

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

/**
 * Sign-in and sign-up both answer with the new user: store it as the session.
 * Everything else cached may belong to a previous user whose session ended
 * without Sign out (it expired, say), so it goes. The session query itself
 * stays: the page that is watching it must see the new user to redirect.
 */
function useAuthMutation<TInput>(path: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: TInput) => apiPost<AuthResponse>(`${AUTH_URL}/${path}`, input),
    onSuccess: (response) => {
      queryClient.removeQueries({
        predicate: (query) => query.queryKey[0] !== queryKeys.auth.session[0],
      })
      queryClient.setQueryData(queryKeys.auth.session, response.data.user)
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
