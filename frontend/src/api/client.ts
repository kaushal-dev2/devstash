// The only module that calls fetch. Every request to Django goes through here.

export type FieldErrors = Record<string, string[]>

interface ApiErrorOptions {
  status: number
  code?: string
  detail?: string
  fieldErrors?: FieldErrors
  data?: unknown
}

/**
 * A failed request.
 * - status 0 with code "network_error": the server couldn't be reached.
 * - code: a stable business error code from the API, such as "pro_required".
 * - fieldErrors: DRF validation errors, {"field": ["message"]}.
 */
export class ApiError extends Error {
  readonly status: number
  readonly code?: string
  readonly detail?: string
  readonly fieldErrors: FieldErrors
  readonly data: unknown

  constructor(message: string, options: ApiErrorOptions) {
    super(message)
    this.name = 'ApiError'
    this.status = options.status
    this.code = options.code
    this.detail = options.detail
    this.fieldErrors = options.fieldErrors ?? {}
    this.data = options.data
  }
}

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'

const UNSAFE_METHODS: ReadonlySet<Method> = new Set(['POST', 'PUT', 'PATCH', 'DELETE'])

export function getCookie(name: string): string | undefined {
  const prefix = `${name}=`
  const cookie = document.cookie
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(prefix))
  return cookie ? decodeURIComponent(cookie.slice(prefix.length)) : undefined
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/**
 * allauth reports errors as `errors: [{message, code, param}]`. Errors with a
 * `param` join fieldErrors under that field; returns the first one without.
 */
function addAllauthErrors(errors: unknown, fieldErrors: FieldErrors): string | undefined {
  if (!Array.isArray(errors)) return undefined
  let general: string | undefined
  for (const error of errors) {
    if (!isRecord(error) || typeof error.message !== 'string') continue
    if (typeof error.param === 'string') {
      fieldErrors[error.param] = [...(fieldErrors[error.param] ?? []), error.message]
    } else {
      general ??= error.message
    }
  }
  return general
}

function toApiError(status: number, data: unknown): ApiError {
  if (!isRecord(data)) {
    return new ApiError(`Request failed with status ${status}`, { status, data })
  }
  const code = typeof data.code === 'string' ? data.code : undefined
  const detail = typeof data.detail === 'string' ? data.detail : undefined
  const fieldErrors: FieldErrors = {}
  for (const [key, value] of Object.entries(data)) {
    if (Array.isArray(value) && value.every((item) => typeof item === 'string')) {
      fieldErrors[key] = value
    }
  }
  const allauthDetail = addAllauthErrors(data.errors, fieldErrors)
  const message = detail ?? allauthDetail
  return new ApiError(message ?? `Request failed with status ${status}`, {
    status,
    code,
    detail: message,
    fieldErrors,
    data,
  })
}

async function readJson(response: Response): Promise<unknown> {
  const text = await response.text()
  if (!text) return undefined
  try {
    return JSON.parse(text)
  } catch {
    return text
  }
}

async function request<T>(
  method: Method,
  path: string,
  body?: unknown,
  extraHeaders: Record<string, string> = {},
): Promise<T> {
  const headers: Record<string, string> = { ...extraHeaders, Accept: 'application/json' }
  // FormData (an upload) goes as it is: the browser sets its Content-Type itself,
  // since only it knows the boundary between the parts.
  const isForm = body instanceof FormData
  if (body !== undefined && !isForm) headers['Content-Type'] = 'application/json'
  if (UNSAFE_METHODS.has(method)) {
    const csrfToken = getCookie('csrftoken')
    if (csrfToken) headers['X-CSRFToken'] = csrfToken
  }

  let response: Response
  try {
    response = await fetch(path, {
      method,
      headers,
      credentials: 'include',
      body: body === undefined || isForm ? body : JSON.stringify(body),
    })
  } catch (error) {
    throw new ApiError("Can't reach the server", {
      status: 0,
      code: 'network_error',
      data: error,
    })
  }

  const data = await readJson(response)
  if (!response.ok) throw toApiError(response.status, data)
  return data as T
}

/** `headers` is for APIs that take a value in a header, such as allauth's keys. */
export function apiGet<T>(path: string, headers?: Record<string, string>): Promise<T> {
  return request<T>('GET', path, undefined, headers)
}

/** `body` is sent as JSON, or as multipart when it is FormData. */
export function apiPost<T>(path: string, body?: unknown): Promise<T> {
  return request<T>('POST', path, body)
}

export function apiPut<T>(path: string, body: unknown): Promise<T> {
  return request<T>('PUT', path, body)
}

export function apiPatch<T>(path: string, body: unknown): Promise<T> {
  return request<T>('PATCH', path, body)
}

export function apiDelete<T = void>(path: string): Promise<T> {
  return request<T>('DELETE', path)
}
