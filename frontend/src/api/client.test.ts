import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { ApiError, apiDelete, apiGet, apiPost, apiPut, getCookie } from '@/api/client'

// The one test file that fakes fetch: client.ts is the code that calls it.
// Every other test mocks client.ts instead.
const fetchMock = vi.fn<typeof fetch>()

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function lastRequestInit(): RequestInit {
  const call = fetchMock.mock.calls.at(-1)
  if (!call) throw new Error('fetch was not called')
  return call[1] ?? {}
}

function clearCookie(name: string): void {
  document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`
}

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  fetchMock.mockReset()
  vi.unstubAllGlobals()
  clearCookie('csrftoken')
  clearCookie('xcsrftoken')
})

describe('requests', () => {
  it('GET sends cookies and no CSRF token', async () => {
    document.cookie = 'csrftoken=token-123; path=/'
    fetchMock.mockResolvedValue(jsonResponse(200, { status: 'ok' }))

    const data = await apiGet<{ status: string }>('/api/health/')

    expect(data).toEqual({ status: 'ok' })
    expect(fetchMock).toHaveBeenCalledWith('/api/health/', expect.anything())
    const init = lastRequestInit()
    expect(init.method).toBe('GET')
    expect(init.credentials).toBe('include')
    expect(init.headers).not.toHaveProperty('X-CSRFToken')
  })

  it('GET can send extra headers, such as an allauth key', async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, {}))

    await apiGet('/_allauth/browser/v1/auth/email/verify', { 'X-Email-Verification-Key': 'k:1' })

    expect(lastRequestInit().headers).toMatchObject({
      'X-Email-Verification-Key': 'k:1',
      Accept: 'application/json',
    })
  })

  it('POST sends the CSRF token from the cookie and a JSON body', async () => {
    document.cookie = 'csrftoken=token-123; path=/'
    fetchMock.mockResolvedValue(jsonResponse(201, { id: 1 }))

    await apiPost('/api/items/', { title: 'Hello' })

    const init = lastRequestInit()
    expect(init.method).toBe('POST')
    expect(init.credentials).toBe('include')
    expect(init.headers).toMatchObject({
      'X-CSRFToken': 'token-123',
      'Content-Type': 'application/json',
    })
    expect(init.body).toBe(JSON.stringify({ title: 'Hello' }))
  })

  it('POST without a csrftoken cookie sends no CSRF header', async () => {
    fetchMock.mockResolvedValue(jsonResponse(201, { id: 1 }))

    await apiPost('/api/items/', { title: 'Hello' })

    expect(lastRequestInit().headers).not.toHaveProperty('X-CSRFToken')
  })

  it('POST sends FormData as it is, leaving Content-Type to the browser', async () => {
    document.cookie = 'csrftoken=token-123; path=/'
    fetchMock.mockResolvedValue(jsonResponse(201, { id: 1 }))
    const form = new FormData()
    form.append('type', 'file')

    await apiPost('/api/uploads/', form)

    const init = lastRequestInit()
    expect(init.body).toBe(form)
    expect(init.headers).toMatchObject({ 'X-CSRFToken': 'token-123' })
    expect(init.headers).not.toHaveProperty('Content-Type')
  })

  it('PUT sends the CSRF token and a JSON body', async () => {
    document.cookie = 'csrftoken=token-123; path=/'
    fetchMock.mockResolvedValue(jsonResponse(200, { id: 1 }))

    await apiPut('/api/items/1/', { title: 'Hello' })

    const init = lastRequestInit()
    expect(init.method).toBe('PUT')
    expect(init.headers).toMatchObject({ 'X-CSRFToken': 'token-123' })
    expect(init.body).toBe(JSON.stringify({ title: 'Hello' }))
  })

  it('DELETE sends the CSRF token and returns nothing for a 204', async () => {
    document.cookie = 'csrftoken=token-123; path=/'
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }))

    const result = await apiDelete('/api/items/1/')

    expect(result).toBeUndefined()
    expect(lastRequestInit().headers).toMatchObject({ 'X-CSRFToken': 'token-123' })
  })
})

describe('errors', () => {
  it('turns a 400 into an ApiError with field errors', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(400, { title: ['This field is required.'] }),
    )

    const error = await apiPost('/api/items/', {}).catch((e: unknown) => e)

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({
      status: 400,
      fieldErrors: { title: ['This field is required.'] },
    })
  })

  it('keeps the business code and detail of a 403', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(403, { code: 'pro_required', detail: 'Upgrade to Pro.' }),
    )

    const error = await apiPost('/api/items/', {}).catch((e: unknown) => e)

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({
      status: 403,
      code: 'pro_required',
      detail: 'Upgrade to Pro.',
      message: 'Upgrade to Pro.',
      fieldErrors: {},
    })
  })

  it("puts allauth's errors under their fields", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(400, {
        status: 400,
        errors: [
          { message: 'Already registered.', code: 'email_taken', param: 'email' },
          { message: 'Too short.', code: 'password_too_short', param: 'password' },
          { message: 'Too common.', code: 'password_too_common', param: 'password' },
        ],
      }),
    )

    const error = await apiPost('/_allauth/browser/v1/auth/signup', {}).catch((e: unknown) => e)

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({
      status: 400,
      detail: undefined,
      fieldErrors: { email: ['Already registered.'], password: ['Too short.', 'Too common.'] },
    })
  })

  it('makes an allauth error without a field the detail', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(400, { status: 400, errors: [{ message: 'Not allowed.', code: 'x' }] }),
    )

    const error = await apiPost('/_allauth/browser/v1/auth/login', {}).catch((e: unknown) => e)

    expect(error).toMatchObject({ detail: 'Not allowed.', message: 'Not allowed.', fieldErrors: {} })
  })

  it('keeps the status of an error with a non-JSON body', async () => {
    fetchMock.mockResolvedValue(new Response('Bad Gateway', { status: 502 }))

    const error = await apiGet('/api/health/').catch((e: unknown) => e)

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 502, code: undefined, data: 'Bad Gateway' })
  })

  it('turns a network failure into status 0 with network_error', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'))

    const error = await apiGet('/api/health/').catch((e: unknown) => e)

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 0, code: 'network_error' })
  })
})

describe('getCookie', () => {
  it('returns the decoded value of the named cookie only', () => {
    document.cookie = 'xcsrftoken=wrong; path=/'
    document.cookie = 'csrftoken=a%20b; path=/'

    expect(getCookie('csrftoken')).toBe('a b')
  })

  it('returns undefined when the cookie is missing', () => {
    expect(getCookie('csrftoken')).toBeUndefined()
  })
})
