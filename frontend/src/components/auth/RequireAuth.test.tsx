import { QueryClientProvider } from '@tanstack/react-query'
import { act, render, screen } from '@testing-library/react'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { ApiError, apiGet } from '@/api/client'
import { queryKeys } from '@/api/queryKeys'
import { RequireAuth } from '@/components/auth/RequireAuth'
import { NO_SESSION, SIGNED_IN_SESSION } from '@/test/apiMocks'
import { createTestQueryClient } from '@/test/utils'

vi.mock('@/api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/api/client')>()),
  apiGet: vi.fn(),
}))

afterEach(() => {
  vi.mocked(apiGet).mockReset()
})

function renderAt(path: string, client = createTestQueryClient()) {
  const router = createMemoryRouter(
    [
      { element: <RequireAuth />, children: [{ path: '/private/:id', element: <h1>Private</h1> }] },
      { path: '/sign-in', element: <h1>Sign in</h1> },
    ],
    { initialEntries: [path] },
  )
  render(
    <QueryClientProvider client={client}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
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

  it('keeps showing the pages when a background re-check fails', async () => {
    vi.mocked(apiGet).mockResolvedValue(SIGNED_IN_SESSION)
    const client = createTestQueryClient()
    renderAt('/private/1', client)
    expect(await screen.findByRole('heading', { name: 'Private' })).toBeInTheDocument()

    vi.mocked(apiGet).mockRejectedValue(new ApiError('down', { status: 503 }))
    await act(() => client.refetchQueries({ queryKey: queryKeys.auth.session }))
    // TanStack Query tells components on a later tick; let RequireAuth re-render.
    await act(() => new Promise((resolve) => setTimeout(resolve, 0)))

    expect(client.getQueryState(queryKeys.auth.session)?.status).toBe('error')
    expect(screen.getByRole('heading', { name: 'Private' })).toBeInTheDocument()
    expect(screen.queryByText(/Couldn't check your sign-in/)).not.toBeInTheDocument()
  })

  it('says so when the session cannot be checked', async () => {
    vi.mocked(apiGet).mockRejectedValue(new ApiError('down', { status: 503 }))

    renderAt('/private/1')

    expect(await screen.findByText("Couldn't check your sign-in. Try again later.")).toBeInTheDocument()
  })
})
