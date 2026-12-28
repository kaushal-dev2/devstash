import { fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { ApiError, apiPost } from '@/api/client'
import { SignInForm } from '@/components/auth/SignInForm'
import { renderWithQueryClient } from '@/test/utils'

vi.mock('@/api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/api/client')>()),
  apiPost: vi.fn(),
}))

afterEach(() => {
  vi.mocked(apiPost).mockReset()
})

function fillAndSubmit(): void {
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'ana@example.com' } })
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'secret-pw-42' } })
  fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))
}

describe('SignInForm', () => {
  it('posts the email and password to allauth', async () => {
    vi.mocked(apiPost).mockReturnValue(new Promise(() => {}))
    renderWithQueryClient(<SignInForm />)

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
    renderWithQueryClient(<SignInForm />)

    fillAndSubmit()

    expect(await screen.findByRole('button', { name: 'Signing in…' })).toBeDisabled()
  })

  it("shows the server's message under the password field", async () => {
    vi.mocked(apiPost).mockRejectedValue(
      new ApiError('x', { status: 400, fieldErrors: { password: ['Wrong email or password.'] } }),
    )
    renderWithQueryClient(<SignInForm />)

    fillAndSubmit()

    expect(await screen.findByText('Wrong email or password.')).toBeInTheDocument()
    expect(screen.getByLabelText('Password')).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'false')
  })

  it('shows a network failure above the button', async () => {
    vi.mocked(apiPost).mockRejectedValue(new ApiError('x', { status: 0 }))
    renderWithQueryClient(<SignInForm />)

    fillAndSubmit()

    expect(await screen.findByRole('alert')).toHaveTextContent("Can't reach the server")
  })
})
