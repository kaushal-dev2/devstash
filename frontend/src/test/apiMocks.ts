import { vi } from 'vitest'

import { ApiError, apiGet } from '@/api/client'
import { MOCK_DASHBOARD, MOCK_ITEM_TYPES, MOCK_SIDEBAR_COLLECTIONS } from '@/lib/mockData'

// For test files that mock '@/api/client' with vi.mock: answers apiGet by path.
const RESPONSES: Record<string, unknown> = {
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

/** Answer each path with its mock data; paths in `failures` reject with their error. */
export function mockApiGetByPath(failures: Record<string, ApiError> = {}): void {
  vi.mocked(apiGet).mockImplementation(((path: string) => {
    if (path in failures) return Promise.reject(failures[path])
    if (path in RESPONSES) return Promise.resolve(RESPONSES[path])
    return Promise.reject(new ApiError(`No mock for ${path}`, { status: 404 }))
  }) as typeof apiGet)
}

/** Leave every request waiting, to see loading states. */
export function mockApiGetPending(): void {
  vi.mocked(apiGet).mockImplementation((() => new Promise(() => {})) as typeof apiGet)
}
