import { describe, expect, it } from 'vitest'

import { ApiError } from '@/api/client'
import { queryClient } from '@/api/queryClient'

// TanStack Query calls retry(failureCount, error) after each failure,
// with failureCount 0 after the first one.
function shouldRetry(failureCount: number, error: Error): boolean {
  const retry = queryClient.getDefaultOptions().queries?.retry
  if (typeof retry !== 'function') throw new Error('retry should be a function')
  return retry(failureCount, error)
}

describe('query retries', () => {
  it('never retries a 4xx error', () => {
    expect(shouldRetry(0, new ApiError('Not found', { status: 404 }))).toBe(false)
    expect(shouldRetry(0, new ApiError('Forbidden', { status: 403 }))).toBe(false)
  })

  it('retries a server error once', () => {
    const error = new ApiError('Bad Gateway', { status: 502 })

    expect(shouldRetry(0, error)).toBe(true)
    expect(shouldRetry(1, error)).toBe(false)
  })

  it('retries a network error once', () => {
    const error = new ApiError("Can't reach the server", {
      status: 0,
      code: 'network_error',
    })

    expect(shouldRetry(0, error)).toBe(true)
    expect(shouldRetry(1, error)).toBe(false)
  })
})
