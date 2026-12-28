import { render, screen, within } from '@testing-library/react'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { describe, expect, it } from 'vitest'

import { routes } from '@/router'

describe('DashboardPage', () => {
  it('shows the stats and the Collections, Pinned and Recent Items sections', () => {
    const router = createMemoryRouter(routes, { initialEntries: ['/dashboard'] })
    render(<RouterProvider router={router} />)
    const main = within(screen.getByRole('main'))

    expect(main.getByRole('heading', { name: 'Dashboard' })).toBeInTheDocument()
    expect(main.getByText('Total Items')).toBeInTheDocument()
    for (const name of ['Collections', 'Pinned', 'Recent Items']) {
      expect(main.getByRole('heading', { name })).toBeInTheDocument()
    }
  })
})
