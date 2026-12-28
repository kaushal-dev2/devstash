import { fireEvent, screen } from '@testing-library/react'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { apiGet, apiPost } from '@/api/client'
import { RegisterPage } from '@/pages/RegisterPage'
import { SignInPage } from '@/pages/SignInPage'
import { CONFIG_URL, GITHUB_CONFIG, NO_SESSION } from '@/test/apiMocks'
import { renderWithQueryClient } from '@/test/utils'
import type { AuthResponse } from '@/types/auth'

vi.mock('@/api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/api/client')>()),
  apiGet: vi.fn(),
  apiPost: vi.fn(),
}))

const SIGNED_IN: AuthResponse = {
  status: 200,
  data: { user: { id: 1, display: 'a@b.co', email: 'a@b.co', has_usable_password: true } },
  meta: { is_authenticated: true },
}

afterEach(() => {
  vi.mocked(apiGet).mockReset()
  vi.mocked(apiPost).mockReset()
})

function renderAt(path: string) {
  const router = createMemoryRouter(
    [
      { path: '/sign-in', element: <SignInPage /> },
      { path: '/register', element: <RegisterPage /> },
      { path: '/dashboard', element: <h1>Dashboard</h1> },
      { path: '/items/:type', element: <h1>Items</h1> },
    ],
    { initialEntries: [path] },
  )
  renderWithQueryClient(<RouterProvider router={router} />)
  return router
}

async function signIn(): Promise<void> {
  vi.mocked(apiPost).mockResolvedValue(SIGNED_IN)
  fireEvent.change(await screen.findByLabelText('Email'), { target: { value: 'a@b.co' } })
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'secret-pw-42' } })
  fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))
}

describe('SignInPage', () => {
  it('shows the form when signed out', async () => {
    vi.mocked(apiGet).mockRejectedValue(NO_SESSION)

    renderAt('/sign-in')

    expect(await screen.findByRole('heading', { name: 'Sign in to DevStash' })).toBeInTheDocument()
  })

  it('goes to the dashboard after signing in', async () => {
    vi.mocked(apiGet).mockRejectedValue(NO_SESSION)
    const router = renderAt('/sign-in')

    await signIn()

    expect(await screen.findByRole('heading', { name: 'Dashboard' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/dashboard')
  })

  it('goes back to a safe ?next= path after signing in', async () => {
    vi.mocked(apiGet).mockRejectedValue(NO_SESSION)
    const router = renderAt('/sign-in?next=%2Fitems%2Fsnippets')

    await signIn()

    expect(await screen.findByRole('heading', { name: 'Items' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/items/snippets')
  })

  it('ignores a ?next= that leaves the site', async () => {
    vi.mocked(apiGet).mockRejectedValue(NO_SESSION)
    const router = renderAt('/sign-in?next=https%3A%2F%2Fevil.example')

    await signIn()

    expect(await screen.findByRole('heading', { name: 'Dashboard' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/dashboard')
  })

  it('sends a signed-in user straight on', async () => {
    vi.mocked(apiGet).mockResolvedValue(SIGNED_IN)

    renderAt('/sign-in')

    expect(await screen.findByRole('heading', { name: 'Dashboard' })).toBeInTheDocument()
  })

  it.each(['/sign-in', '/register'])('%s says emails are not delivered', async (path) => {
    vi.mocked(apiGet).mockRejectedValue(NO_SESSION)

    renderAt(path)

    expect(await screen.findByText(/Emails aren't delivered in this demo/)).toBeInTheDocument()
  })

  it('keeps ?next= on the link to the register page', async () => {
    vi.mocked(apiGet).mockRejectedValue(NO_SESSION)

    renderAt('/sign-in?next=%2Fitems%2Fsnippets')

    expect(await screen.findByRole('link', { name: 'Create an account' })).toHaveAttribute(
      'href',
      '/register?next=%2Fitems%2Fsnippets',
    )
  })
})

describe('GitHub on the auth pages', () => {
  it.each(['/sign-in', '/register'])('offers GitHub on %s when the server has it', async (path) => {
    vi.mocked(apiGet).mockImplementation(((url: string) =>
      url === CONFIG_URL ? Promise.resolve(GITHUB_CONFIG) : Promise.reject(NO_SESSION)) as typeof apiGet)

    renderAt(path)

    expect(await screen.findByRole('button', { name: 'GitHub' })).toBeInTheDocument()
    expect(screen.getByText(/Use Sign in with GitHub\./)).toBeInTheDocument()
  })
})
