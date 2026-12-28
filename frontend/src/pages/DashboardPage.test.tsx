import { screen, within } from '@testing-library/react'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { ApiError, apiGet } from '@/api/client'
import { routes } from '@/router'
import { mockApiGetByPath, mockApiGetPending, SIGNED_OUT } from '@/test/apiMocks'
import { renderWithQueryClient } from '@/test/utils'

vi.mock('@/api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/api/client')>()),
  apiGet: vi.fn(),
}))

afterEach(() => {
  vi.mocked(apiGet).mockReset()
})

function renderDashboard() {
  const router = createMemoryRouter(routes, { initialEntries: ['/dashboard'] })
  renderWithQueryClient(<RouterProvider router={router} />)
  return within(screen.getByRole('main'))
}

describe('DashboardPage', () => {
  it('shows the stats and the Collections, Pinned and Recent Items sections', async () => {
    mockApiGetByPath()

    const main = renderDashboard()

    expect(await main.findByText('Total Items')).toBeInTheDocument()
    expect(main.getByRole('heading', { name: 'Dashboard' })).toBeInTheDocument()
    for (const name of ['Collections', 'Pinned', 'Recent Items']) {
      expect(main.getByRole('heading', { name })).toBeInTheDocument()
    }
    expect(vi.mocked(apiGet)).toHaveBeenCalledWith('/api/dashboard/')
  })

  it('shows a loading line until the data arrives', () => {
    mockApiGetPending()

    const main = renderDashboard()

    expect(main.getByText('Loading your dashboard…')).toBeInTheDocument()
    expect(main.queryByText('Total Items')).not.toBeInTheDocument()
  })

  it('says when you are signed out and links to the dev sign-in page', async () => {
    mockApiGetByPath({ '/api/dashboard/': SIGNED_OUT })

    const main = renderDashboard()

    expect(await main.findByText("You're signed out.")).toBeInTheDocument()
    expect(main.getByRole('link', { name: 'Sign in (development)' })).toHaveAttribute(
      'href',
      '/api/dev-auth/login/?next=/dashboard',
    )
  })

  it('says the dashboard could not load for other errors', async () => {
    mockApiGetByPath({ '/api/dashboard/': new ApiError('Server error', { status: 500 }) })

    const main = renderDashboard()

    expect(
      await main.findByText("Couldn't load your dashboard. Try again later."),
    ).toBeInTheDocument()
  })
})
