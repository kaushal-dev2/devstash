import { fireEvent, screen } from '@testing-library/react'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { ApiError, apiGet, apiPost } from '@/api/client'
import { VerifyEmailPage } from '@/pages/VerifyEmailPage'
import { NO_SESSION } from '@/test/apiMocks'
import { renderWithQueryClient } from '@/test/utils'

vi.mock('@/api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/api/client')>()),
  apiGet: vi.fn(),
  apiPost: vi.fn(),
}))

const USER = { id: 3, display: 'ana@example.com', email: 'ana@example.com', has_usable_password: true }
const KEY_OK = { status: 200, data: { email: 'ana@example.com', user: USER }, meta: { is_authenticating: true } }
const BAD_KEY = new ApiError('Invalid or expired key.', {
  status: 400,
  fieldErrors: { key: ['Invalid or expired key.'] },
})

afterEach(() => {
  vi.mocked(apiGet).mockReset()
  vi.mocked(apiPost).mockReset()
})

// The link in the email carries the key URL-encoded, as allauth writes it.
function renderLink(path = '/verify-email/MQ%3A1abc%3Axyz') {
  const router = createMemoryRouter(
    [
      { path: '/verify-email/:key', element: <VerifyEmailPage /> },
      { path: '/dashboard', element: <h1>Dashboard</h1> },
      { path: '/sign-in', element: <h1>Sign in page</h1> },
    ],
    { initialEntries: [path] },
  )
  renderWithQueryClient(<RouterProvider router={router} />)
  return router
}

describe('VerifyEmailPage', () => {
  it('checks the link first', () => {
    vi.mocked(apiGet).mockReturnValue(new Promise(() => {}))

    renderLink()

    expect(screen.getByText('Checking your link…')).toBeInTheDocument()
  })

  it('sends allauth the decoded key', async () => {
    vi.mocked(apiGet).mockResolvedValue(KEY_OK)

    renderLink()

    await screen.findByRole('button', { name: 'Confirm' })
    expect(apiGet).toHaveBeenCalledWith('/_allauth/browser/v1/auth/email/verify', {
      'X-Email-Verification-Key': 'MQ:1abc:xyz',
    })
  })

  it('says when the link is invalid or expired', async () => {
    vi.mocked(apiGet).mockRejectedValue(BAD_KEY)

    renderLink()

    expect(await screen.findByRole('heading', { name: 'Link not valid' })).toBeInTheDocument()
    expect(screen.getByText('This link is invalid or has expired.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Confirm' })).not.toBeInTheDocument()
  })

  it('names the address and waits for a click before confirming', async () => {
    vi.mocked(apiGet).mockResolvedValue(KEY_OK)

    renderLink()

    expect(await screen.findByText(/Confirm that ana@example.com is your email/)).toBeInTheDocument()
    expect(apiPost).not.toHaveBeenCalled()
  })

  it('goes to the dashboard when confirming signs in', async () => {
    vi.mocked(apiGet).mockResolvedValue(KEY_OK)
    vi.mocked(apiPost).mockResolvedValue({ status: 200, data: { user: USER }, meta: { is_authenticated: true } })
    const router = renderLink()

    fireEvent.click(await screen.findByRole('button', { name: 'Confirm' }))

    expect(await screen.findByRole('heading', { name: 'Dashboard' })).toBeInTheDocument()
    expect(apiPost).toHaveBeenCalledWith('/_allauth/browser/v1/auth/email/verify', {
      key: 'MQ:1abc:xyz',
    })
    expect(router.state.location.pathname).toBe('/dashboard')
  })

  it('asks to sign in when confirmed in another browser', async () => {
    vi.mocked(apiGet).mockResolvedValue(KEY_OK)
    vi.mocked(apiPost).mockRejectedValue(NO_SESSION)
    renderLink()

    fireEvent.click(await screen.findByRole('button', { name: 'Confirm' }))

    expect(await screen.findByRole('heading', { name: 'Email confirmed' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/sign-in')
  })

  it('disables the button while confirming', async () => {
    vi.mocked(apiGet).mockResolvedValue(KEY_OK)
    vi.mocked(apiPost).mockReturnValue(new Promise(() => {}))
    renderLink()

    fireEvent.click(await screen.findByRole('button', { name: 'Confirm' }))

    expect(await screen.findByRole('button', { name: 'Confirming…' })).toBeDisabled()
  })
})
