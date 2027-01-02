import { vi } from 'vitest'

import { ApiError, apiGet } from '@/api/client'
import {
  MOCK_DASHBOARD,
  MOCK_ITEM_TYPES,
  MOCK_SESSION_USER,
  MOCK_SIDEBAR_COLLECTIONS,
} from '@/lib/mockData'
import { MOCK_ME, MOCK_PLANS } from '@/test/planMocks'

// For test files that mock '@/api/client' with vi.mock: answers apiGet by path.
export const SESSION_URL = '/_allauth/browser/v1/auth/session'

/** allauth's answer to GET session when the mock user is signed in. */
export const SIGNED_IN_SESSION = {
  status: 200,
  data: { user: MOCK_SESSION_USER },
  meta: { is_authenticated: true },
}

export const CONFIG_URL = '/_allauth/browser/v1/config'

/** allauth's GET config without GitHub keys on the server. */
export const NO_PROVIDERS_CONFIG = { status: 200, data: { socialaccount: { providers: [] } } }

/** allauth's GET config with GitHub's keys set. */
export const GITHUB_CONFIG = {
  status: 200,
  data: {
    socialaccount: {
      providers: [{ id: 'github', name: 'GitHub', flows: ['provider_redirect'] }],
    },
  },
}

const RESPONSES: Record<string, unknown> = {
  [SESSION_URL]: SIGNED_IN_SESSION,
  [CONFIG_URL]: NO_PROVIDERS_CONFIG,
  '/api/me/': MOCK_ME,
  '/api/billing/plans/': MOCK_PLANS,
  '/api/health/': { status: 'ok', database: 'ok' },
  '/api/dashboard/': MOCK_DASHBOARD,
  '/api/item-types/': MOCK_ITEM_TYPES,
  '/api/collections/sidebar/': MOCK_SIDEBAR_COLLECTIONS,
}

/** The error DRF's session auth gives a signed-out request. */
export const SIGNED_OUT = new ApiError('Authentication credentials were not provided.', {
  status: 403,
  detail: 'Authentication credentials were not provided.',
})

/** allauth's answer to GET session when nobody is signed in. */
export const NO_SESSION = new ApiError('Request failed with status 401', { status: 401 })

/** allauth's 401 when the email must be confirmed before signing in. */
export const EMAIL_VERIFICATION_PENDING = new ApiError('Request failed with status 401', {
  status: 401,
  data: {
    status: 401,
    data: { flows: [{ id: 'login' }, { id: 'signup' }, { id: 'verify_email', is_pending: true }] },
    meta: { is_authenticated: false },
  },
})

/** allauth's 401 when GitHub gave no usable verified email. */
export const PROVIDER_SIGNUP_PENDING = new ApiError('Request failed with status 401', {
  status: 401,
  data: {
    status: 401,
    data: { flows: [{ id: 'login' }, { id: 'provider_signup', is_pending: true }] },
    meta: { is_authenticated: false },
  },
})

/** Answer each path with its mock data; paths in `failures` reject with their error.
 * The mock user is signed in; pass `{ [SESSION_URL]: NO_SESSION }` to sign out. */
export function mockApiGetByPath(failures: Record<string, ApiError> = {}): void {
  vi.mocked(apiGet).mockImplementation(((path: string) => {
    if (path in failures) return Promise.reject(failures[path])
    if (path in RESPONSES) return Promise.resolve(RESPONSES[path])
    return Promise.reject(new ApiError(`No mock for ${path}`, { status: 404 }))
  }) as typeof apiGet)
}

/** Leave every request waiting, to see loading states. The session still
 * answers (signed in), so RequireAuth lets the page through. */
export function mockApiGetPending(): void {
  vi.mocked(apiGet).mockImplementation(((path: string) =>
    path === SESSION_URL
      ? Promise.resolve(SIGNED_IN_SESSION)
      : new Promise(() => {})) as typeof apiGet)
}
