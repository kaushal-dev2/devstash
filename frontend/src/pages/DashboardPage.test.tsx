import { QueryClientProvider } from '@tanstack/react-query'
import { act, render, screen, within } from '@testing-library/react'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { ApiError, apiGet } from '@/api/client'
import { queryKeys } from '@/api/queryKeys'
import { routes } from '@/router'
import { mockApiGetByPath, mockApiGetPending, SIGNED_OUT } from '@/test/apiMocks'
import { createTestQueryClient, renderWithQueryClient } from '@/test/utils'

vi.mock('@/api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/api/client')>()),
  apiGet: vi.fn(),
}))

afterEach(() => {
  vi.mocked(apiGet).mockReset()
})

// RequireAuth checks the session first, so the page's <main> appears a moment later.
async function renderDashboard() {
  const router = createMemoryRouter(routes, { initialEntries: ['/dashboard'] })
  renderWithQueryClient(<RouterProvider router={router} />)
  return within(await screen.findByRole('main'))
}

describe('DashboardPage', () => {
  it('shows the stats and the Collections, Pinned and Recent Items sections', async () => {
    mockApiGetByPath()

    const main = await renderDashboard()

    expect(await main.findByText('Total Items')).toBeInTheDocument()
    expect(main.getByRole('heading', { name: 'Dashboard' })).toBeInTheDocument()
    for (const name of ['Collections', 'Pinned', 'Recent Items']) {
      expect(main.getByRole('heading', { name })).toBeInTheDocument()
    }
    expect(vi.mocked(apiGet)).toHaveBeenCalledWith('/api/dashboard/')
  })

  it('shows a loading line until the data arrives', async () => {
    mockApiGetPending()

    const main = await renderDashboard()

    expect(main.getByText('Loading your dashboard…')).toBeInTheDocument()
    expect(main.queryByText('Total Items')).not.toBeInTheDocument()
  })

  it('says when the session ended and links to sign in again', async () => {
    mockApiGetByPath({ '/api/dashboard/': SIGNED_OUT })

    const main = await renderDashboard()

    expect(await main.findByText("You're signed out.")).toBeInTheDocument()
    expect(main.getByRole('link', { name: 'Sign in again' })).toHaveAttribute(
      'href',
      '/sign-in?next=%2Fdashboard',
    )
  })

  it('says the dashboard could not load for other errors', async () => {
    mockApiGetByPath({ '/api/dashboard/': new ApiError('Server error', { status: 500 }) })

    const main = await renderDashboard()

    expect(
      await main.findByText("Couldn't load your dashboard. Try again later."),
    ).toBeInTheDocument()
  })

  it('keeps showing the data when a background refetch fails', async () => {
    mockApiGetByPath()
    const client = createTestQueryClient()
    const router = createMemoryRouter(routes, { initialEntries: ['/dashboard'] })
    render(
      <QueryClientProvider client={client}>
        <RouterProvider router={router} />
      </QueryClientProvider>,
    )
    const main = within(await screen.findByRole('main'))
    expect(await main.findByText('Total Items')).toBeInTheDocument()

    mockApiGetByPath({ '/api/dashboard/': SIGNED_OUT })
    await act(() => client.refetchQueries({ queryKey: queryKeys.dashboard }))
    // TanStack Query tells components on a later tick; let the page re-render.
    await act(() => new Promise((resolve) => setTimeout(resolve, 0)))
    expect(client.getQueryState(queryKeys.dashboard)?.status).toBe('error')

    expect(main.getByText('Total Items')).toBeInTheDocument()
    expect(main.queryByText("You're signed out.")).not.toBeInTheDocument()
  })
})
