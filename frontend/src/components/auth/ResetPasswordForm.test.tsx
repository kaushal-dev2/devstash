import { act, fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { ApiError, apiPost } from '@/api/client'
import { ResetPasswordForm } from '@/components/auth/ResetPasswordForm'
import { NO_SESSION } from '@/test/apiMocks'
import { renderWithQueryClient } from '@/test/utils'

vi.mock('@/api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/api/client')>()),
  apiPost: vi.fn(),
}))

afterEach(() => {
  vi.mocked(apiPost).mockReset()
})

function renderForm(onDone = vi.fn()) {
  renderWithQueryClient(<ResetPasswordForm resetKey="2-abc" onDone={onDone} />)
  return onDone
}

function submit(confirm = 'a-new-password-42'): void {
  fireEvent.change(screen.getByLabelText('New password'), {
    target: { value: 'a-new-password-42' },
  })
  fireEvent.change(screen.getByLabelText('Confirm new password'), { target: { value: confirm } })
  fireEvent.click(screen.getByRole('button', { name: 'Set new password' }))
}

describe('ResetPasswordForm', () => {
  it('posts the key and the new password, then reports done', async () => {
    vi.mocked(apiPost).mockRejectedValue(NO_SESSION) // allauth's "done, signed out"
    const onDone = renderForm()

    submit()

    await waitFor(() => expect(onDone).toHaveBeenCalled())
    expect(apiPost).toHaveBeenCalledWith('/_allauth/browser/v1/auth/password/reset', {
      key: '2-abc',
      password: 'a-new-password-42',
    })
  })

  it('stops mismatched passwords before they reach the server', async () => {
    renderForm()

    submit('something-else')
    await act(() => new Promise((resolve) => setTimeout(resolve, 0)))

    expect(screen.getByText("Passwords don't match.")).toBeInTheDocument()
    expect(apiPost).not.toHaveBeenCalled()
  })

  it("shows Django's password rules under the field", async () => {
    vi.mocked(apiPost).mockRejectedValue(
      new ApiError('x', { status: 400, fieldErrors: { password: ['This password is too common.'] } }),
    )
    const onDone = renderForm()

    submit()

    expect(await screen.findByText('This password is too common.')).toBeInTheDocument()
    expect(screen.getByLabelText('New password')).toHaveAttribute('aria-invalid', 'true')
    expect(onDone).not.toHaveBeenCalled()
  })

  it('shows a key that stopped working above the button', async () => {
    vi.mocked(apiPost).mockRejectedValue(
      new ApiError('x', { status: 400, fieldErrors: { key: ['Invalid or expired key.'] } }),
    )
    renderForm()

    submit()

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid or expired key.')
  })
})
