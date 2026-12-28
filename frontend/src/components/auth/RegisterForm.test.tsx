import { act, fireEvent, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { ApiError, apiPost } from '@/api/client'
import { RegisterForm } from '@/components/auth/RegisterForm'
import { EMAIL_VERIFICATION_PENDING } from '@/test/apiMocks'
import { renderWithQueryClient } from '@/test/utils'

vi.mock('@/api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/api/client')>()),
  apiPost: vi.fn(),
}))

afterEach(() => {
  vi.mocked(apiPost).mockReset()
})

function fillAndSubmit(confirm = 'secret-pw-42'): void {
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'ana@example.com' } })
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'secret-pw-42' } })
  fireEvent.change(screen.getByLabelText('Confirm password'), { target: { value: confirm } })
  fireEvent.click(screen.getByRole('button', { name: 'Create account' }))
}

describe('RegisterForm', () => {
  it('sends the email and one password to allauth', async () => {
    vi.mocked(apiPost).mockReturnValue(new Promise(() => {}))
    renderWithQueryClient(<RegisterForm />)

    fillAndSubmit()

    // TanStack Query runs the mutation on a later tick.
    await waitFor(() => expect(apiPost).toHaveBeenCalled())
    expect(apiPost).toHaveBeenCalledWith('/_allauth/browser/v1/auth/signup', {
      email: 'ana@example.com',
      password: 'secret-pw-42',
    })
  })

  it('stops mismatched passwords before they reach the server', async () => {
    renderWithQueryClient(<RegisterForm />)

    fillAndSubmit('something-else')
    // Give a mutation the tick it would need to call the API.
    await act(() => new Promise((resolve) => setTimeout(resolve, 0)))

    expect(screen.getByText("Passwords don't match.")).toBeInTheDocument()
    expect(screen.getByLabelText('Confirm password')).toHaveAttribute('aria-invalid', 'true')
    expect(apiPost).not.toHaveBeenCalled()
  })

  it("shows the server's errors under email and password", async () => {
    vi.mocked(apiPost).mockRejectedValue(
      new ApiError('x', {
        status: 400,
        fieldErrors: {
          email: ['A user is already registered with this email address.'],
          password: ['This password is too common.'],
        },
      }),
    )
    renderWithQueryClient(<RegisterForm />)

    fillAndSubmit()

    expect(
      await screen.findByText('A user is already registered with this email address.'),
    ).toBeInTheDocument()
    expect(screen.getByText('This password is too common.')).toBeInTheDocument()
  })

  it('disables the button while creating the account', async () => {
    vi.mocked(apiPost).mockReturnValue(new Promise(() => {}))
    renderWithQueryClient(<RegisterForm />)

    fillAndSubmit()

    expect(await screen.findByRole('button', { name: 'Creating account…' })).toBeDisabled()
  })

  it('shows "Check your email" instead of the form when allauth waits for the link', async () => {
    vi.mocked(apiPost).mockRejectedValue(EMAIL_VERIFICATION_PENDING)
    renderWithQueryClient(<MemoryRouter><RegisterForm /></MemoryRouter>)

    fillAndSubmit()

    expect(await screen.findByRole('heading', { name: 'Check your email' })).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('ana@example.com')
    expect(screen.queryByRole('button', { name: 'Create account' })).not.toBeInTheDocument()
  })
})
