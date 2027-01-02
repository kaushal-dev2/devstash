import { describe, expect, it } from 'vitest'

import { ApiError } from '@/api/client'
import { toFormErrors } from '@/lib/formErrors'

describe('toFormErrors', () => {
  it('keeps field errors and the detail', () => {
    const error = new ApiError('x', { status: 400, fieldErrors: { email: ['Taken.'] } })

    expect(toFormErrors(error)).toEqual({ fields: { email: ['Taken.'] }, general: undefined })
  })

  it('makes a detail without field errors the general message', () => {
    const error = new ApiError('x', { status: 403, detail: 'Not allowed.' })

    expect(toFormErrors(error)).toEqual({ fields: {}, general: 'Not allowed.' })
  })

  it("keeps the server's code for a refused action", () => {
    const error = new ApiError('x', { status: 403, code: 'limit_reached', detail: 'Full.' })

    expect(toFormErrors(error)).toEqual({ fields: {}, general: 'Full.', code: 'limit_reached' })
  })

  it('explains a network failure and too many attempts', () => {
    expect(toFormErrors(new ApiError('x', { status: 0 })).general).toMatch(/reach the server/)
    expect(toFormErrors(new ApiError('x', { status: 429 })).general).toMatch(/Too many/)
  })

  it('has a fallback for anything else', () => {
    expect(toFormErrors(new Error('boom')).general).toBe('Something went wrong. Try again.')
  })
})
