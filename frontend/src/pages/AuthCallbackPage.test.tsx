import { screen } from '@testing-library/react'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { apiGet } from '@/api/client'
import { AuthCallbackPage } from '@/pages/AuthCallbackPage'
import {
  EMAIL_VERIFICATION_PENDING,
  NO_SESSION,
  PROVIDER_SIGNUP_PENDING,
  SIGNED_IN_SESSION,
} from '@/test/apiMocks'
import { renderWithQueryClient } from '@/test/utils'

vi.mock('@/api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/api/client')>()),
  apiGet: vi.fn(),
}))

afterEach(() => {
  vi.mocked(apiGet).mockReset()
})

function renderAt(path: string) {
  const router = createMemoryRouter(
    [
      { path: '/auth/callback', element: <AuthCallbackPage /> },
      { path: '/dashboard', element: <h1>Dashboard</h1> },
      { path: '/items/:type', element: <h1>Items</h1> },
    ],
    { initialEntries: [path] },
  )
  renderWithQueryClient(<RouterProvider router={router} />)
  return router
}

describe('AuthCallbackPage', () => {
  it('says you cancelled, without asking the server', async () => {
    renderAt('/auth/callback?next=%2Fitems%2Fsnippets&error=cancelled')

    expect(
      await screen.findByRole('heading', { name: "GitHub sign-in didn't finish" }),
    ).toBeInTheDocument()
    expect(screen.getByText('You cancelled on GitHub.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Back to sign in' })).toHaveAttribute(
      'href',
      '/sign-in?next=%2Fitems%2Fsnippets',
    )
    expect(apiGet).not.toHaveBeenCalled()
  })

  it('asks to try again for any other error', async () => {
    renderAt('/auth/callback?error=unknown')

    expect(await screen.findByText('Something went wrong. Try again.')).toBeInTheDocument()
  })

  it('shows progress while the session is read', () => {
    vi.mocked(apiGet).mockReturnValue(new Promise(() => {}))

    renderAt('/auth/callback?next=%2Fdashboard')

    expect(screen.getByRole('heading', { name: 'Signing you in…' })).toBeInTheDocument()
  })

  it('goes on to next once signed in', async () => {
    vi.mocked(apiGet).mockResolvedValue(SIGNED_IN_SESSION)

    const router = renderAt('/auth/callback?next=%2Fitems%2Fsnippets')

    expect(await screen.findByRole('heading', { name: 'Items' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/items/snippets')
  })

  it('never follows a next that leaves the site', async () => {
    vi.mocked(apiGet).mockResolvedValue(SIGNED_IN_SESSION)

    renderAt('/auth/callback?next=https%3A%2F%2Fevil.example')

    expect(await screen.findByRole('heading', { name: 'Dashboard' })).toBeInTheDocument()
  })

  it('asks an existing account to confirm its email first', async () => {
    vi.mocked(apiGet).mockRejectedValue(EMAIL_VERIFICATION_PENDING)

    renderAt('/auth/callback')

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Open the link we sent to your email to finish signing in.',
    )
  })

  it('sends a GitHub account without a usable email to register', async () => {
    vi.mocked(apiGet).mockRejectedValue(PROVIDER_SIGNUP_PENDING)

    renderAt('/auth/callback')

    expect(await screen.findByRole('link', { name: 'Register with email' })).toHaveAttribute(
      'href',
      '/register',
    )
  })

  it("says it didn't finish when nobody is signed in", async () => {
    vi.mocked(apiGet).mockRejectedValue(NO_SESSION)

    renderAt('/auth/callback')

    expect(await screen.findByText('Something went wrong. Try again.')).toBeInTheDocument()
  })
})
