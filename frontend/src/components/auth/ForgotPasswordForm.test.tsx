import { fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { ApiError, apiPost } from '@/api/client'
import { ForgotPasswordForm } from '@/components/auth/ForgotPasswordForm'
import { renderWithQueryClient } from '@/test/utils'

vi.mock('@/api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/api/client')>()),
  apiPost: vi.fn(),
}))

afterEach(() => {
  vi.mocked(apiPost).mockReset()
})

function submit(email = 'ana@example.com'): void {
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: email } })
  fireEvent.click(screen.getByRole('button', { name: 'Send reset link' }))
}

describe('ForgotPasswordForm', () => {
  it('posts the email to allauth', async () => {
    vi.mocked(apiPost).mockReturnValue(new Promise(() => {}))
    renderWithQueryClient(<ForgotPasswordForm />)

    submit()

    await waitFor(() => expect(apiPost).toHaveBeenCalled())
    expect(apiPost).toHaveBeenCalledWith('/_allauth/browser/v1/auth/password/request', {
      email: 'ana@example.com',
    })
  })

  it("answers the same way whether or not there's an account", async () => {
    vi.mocked(apiPost).mockResolvedValue({ status: 200 })
    renderWithQueryClient(<ForgotPasswordForm />)

    submit('nobody@example.com')

    expect(await screen.findByRole('status')).toHaveTextContent(
      "If an account exists for nobody@example.com, we've sent a reset link.",
    )
  })

  it('disables the button while sending', async () => {
    vi.mocked(apiPost).mockReturnValue(new Promise(() => {}))
    renderWithQueryClient(<ForgotPasswordForm />)

    submit()

    expect(await screen.findByRole('button', { name: 'Sending…' })).toBeDisabled()
  })

  it('says when there have been too many requests', async () => {
    vi.mocked(apiPost).mockRejectedValue(new ApiError('x', { status: 429 }))
    renderWithQueryClient(<ForgotPasswordForm />)

    submit()

    expect(await screen.findByRole('alert')).toHaveTextContent('Too many attempts')
  })
})
