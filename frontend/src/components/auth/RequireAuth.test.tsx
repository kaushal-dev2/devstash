import { screen } from '@testing-library/react'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { ApiError, apiGet } from '@/api/client'
import { RequireAuth } from '@/components/auth/RequireAuth'
import { NO_SESSION, SIGNED_IN_SESSION } from '@/test/apiMocks'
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
      { element: <RequireAuth />, children: [{ path: '/private/:id', element: <h1>Private</h1> }] },
      { path: '/sign-in', element: <h1>Sign in</h1> },
    ],
    { initialEntries: [path] },
  )
  renderWithQueryClient(<RouterProvider router={router} />)
  return router
}

describe('RequireAuth', () => {
  it('shows a loading line while the session is checked', () => {
    vi.mocked(apiGet).mockReturnValue(new Promise(() => {}))

    renderAt('/private/1')

    expect(screen.getByText('Loading…')).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Private' })).not.toBeInTheDocument()
  })

  it('shows the page when signed in', async () => {
    vi.mocked(apiGet).mockResolvedValue(SIGNED_IN_SESSION)

    renderAt('/private/1')

    expect(await screen.findByRole('heading', { name: 'Private' })).toBeInTheDocument()
  })

  it('sends a signed-out visitor to sign in, keeping the path and query as next', async () => {
    vi.mocked(apiGet).mockRejectedValue(NO_SESSION)

    const router = renderAt('/private/7?page=2')

    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/sign-in')
    expect(router.state.location.search).toBe('?next=%2Fprivate%2F7%3Fpage%3D2')
  })

  it('says so when the session cannot be checked', async () => {
    vi.mocked(apiGet).mockRejectedValue(new ApiError('down', { status: 503 }))

    renderAt('/private/1')

    expect(await screen.findByText("Couldn't check your sign-in. Try again later.")).toBeInTheDocument()
  })
})
