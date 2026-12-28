import { fireEvent, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { ApiError, apiPost } from '@/api/client'
import { SignInForm } from '@/components/auth/SignInForm'
import { EMAIL_VERIFICATION_PENDING } from '@/test/apiMocks'
import { renderWithQueryClient } from '@/test/utils'

vi.mock('@/api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/api/client')>()),
  apiPost: vi.fn(),
}))

afterEach(() => {
  vi.mocked(apiPost).mockReset()
})

function renderForm(): void {
  renderWithQueryClient(
    <MemoryRouter>
      <SignInForm />
    </MemoryRouter>,
  )
}

function fillAndSubmit(): void {
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'ana@example.com' } })
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'secret-pw-42' } })
  fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))
}

describe('SignInForm', () => {
  it('posts the email and password to allauth', async () => {
    vi.mocked(apiPost).mockReturnValue(new Promise(() => {}))
    renderForm()

    fillAndSubmit()

    // TanStack Query runs the mutation on a later tick.
    await waitFor(() => expect(apiPost).toHaveBeenCalled())
    expect(apiPost).toHaveBeenCalledWith('/_allauth/browser/v1/auth/login', {
      email: 'ana@example.com',
      password: 'secret-pw-42',
    })
  })

  it('disables the button while signing in', async () => {
    vi.mocked(apiPost).mockReturnValue(new Promise(() => {}))
    renderForm()

    fillAndSubmit()

    expect(await screen.findByRole('button', { name: 'Signing in…' })).toBeDisabled()
  })

  it("shows the server's message under the password field", async () => {
    vi.mocked(apiPost).mockRejectedValue(
      new ApiError('x', { status: 400, fieldErrors: { password: ['Wrong email or password.'] } }),
    )
    renderForm()

    fillAndSubmit()

    expect(await screen.findByText('Wrong email or password.')).toBeInTheDocument()
    expect(screen.getByLabelText('Password')).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'false')
  })

  it('shows a network failure above the button', async () => {
    vi.mocked(apiPost).mockRejectedValue(new ApiError('x', { status: 0 }))
    renderForm()

    fillAndSubmit()

    expect(await screen.findByRole('alert')).toHaveTextContent("Can't reach the server")
  })

  it('shows "Check your email" instead of the form when allauth waits for the link', async () => {
    vi.mocked(apiPost).mockRejectedValue(EMAIL_VERIFICATION_PENDING)
    renderForm()

    fillAndSubmit()

    expect(await screen.findByRole('heading', { name: 'Check your email' })).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('ana@example.com')
    expect(screen.queryByRole('button', { name: 'Sign in' })).not.toBeInTheDocument()
  })

  it('"Back to sign in" brings the form back', async () => {
    vi.mocked(apiPost).mockRejectedValue(EMAIL_VERIFICATION_PENDING)
    renderForm()
    fillAndSubmit()

    fireEvent.click(await screen.findByRole('button', { name: 'Back to sign in' }))

    expect(await screen.findByRole('button', { name: 'Sign in' })).toBeInTheDocument()
  })

  it('links to the forgot-password page', () => {
    renderForm()

    expect(screen.getByRole('link', { name: 'Forgot password?' })).toHaveAttribute(
      'href',
      '/forgot-password',
    )
  })
})
