import { fireEvent, screen } from '@testing-library/react'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { ApiError, apiGet, apiPost } from '@/api/client'
import { ForgotPasswordPage } from '@/pages/ForgotPasswordPage'
import { ResetPasswordPage } from '@/pages/ResetPasswordPage'
import { NO_SESSION } from '@/test/apiMocks'
import { renderWithQueryClient } from '@/test/utils'

vi.mock('@/api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/api/client')>()),
  apiGet: vi.fn(),
  apiPost: vi.fn(),
}))

const USER = { id: 2, display: 'ana@example.com', email: 'ana@example.com', has_usable_password: true }
const KEY_OK = { status: 200, data: { user: USER } }

afterEach(() => {
  vi.mocked(apiGet).mockReset()
  vi.mocked(apiPost).mockReset()
})

function renderAt(path: string) {
  const router = createMemoryRouter(
    [
      { path: '/reset-password/:key', element: <ResetPasswordPage /> },
      { path: '/forgot-password', element: <ForgotPasswordPage /> },
    ],
    { initialEntries: [path] },
  )
  renderWithQueryClient(<RouterProvider router={router} />)
}

describe('ResetPasswordPage', () => {
  it('checks the link first', () => {
    vi.mocked(apiGet).mockReturnValue(new Promise(() => {}))

    renderAt('/reset-password/2-abc')

    expect(screen.getByText('Checking your link…')).toBeInTheDocument()
  })

  it('sends allauth the decoded key', async () => {
    vi.mocked(apiGet).mockResolvedValue(KEY_OK)

    renderAt('/reset-password/2-a%3Ab')

    await screen.findByLabelText('New password')
    expect(apiGet).toHaveBeenCalledWith('/_allauth/browser/v1/auth/password/reset', {
      'X-Password-Reset-Key': '2-a:b',
    })
  })

  it('says when the link is invalid or expired, and offers a new one', async () => {
    vi.mocked(apiGet).mockRejectedValue(new ApiError('x', { status: 400 }))

    renderAt('/reset-password/bad')

    expect(await screen.findByRole('heading', { name: 'Link not valid' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Request a new link' })).toHaveAttribute(
      'href',
      '/forgot-password',
    )
  })

  it('names the account and says "Password changed" when done', async () => {
    vi.mocked(apiGet).mockResolvedValue(KEY_OK)
    vi.mocked(apiPost).mockRejectedValue(NO_SESSION)
    renderAt('/reset-password/2-abc')
    expect(await screen.findByText('For ana@example.com')).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('New password'), { target: { value: 'pw-new-123456' } })
    fireEvent.change(screen.getByLabelText('Confirm new password'), {
      target: { value: 'pw-new-123456' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Set new password' }))

    expect(await screen.findByRole('heading', { name: 'Password changed' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/sign-in')
  })
})

describe('ForgotPasswordPage', () => {
  it('says emails are not delivered', async () => {
    vi.mocked(apiGet).mockRejectedValue(NO_SESSION)

    renderAt('/forgot-password')

    expect(await screen.findByText(/Emails aren't delivered in this demo/)).toBeInTheDocument()
  })
})
