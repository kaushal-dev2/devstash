import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { describe, expect, it } from 'vitest'

import { routes } from '@/router'

// The app's real routes, so these tests cover the layout route too.
// Tests load no CSS, so the desktop sidebar is always in the page here.
function renderAt(path: string): void {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(<RouterProvider router={router} />)
}

describe('DashboardLayout', () => {
  it('wraps /dashboard in the top bar and the sidebar', () => {
    renderAt('/dashboard')

    expect(screen.getByRole('banner')).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'Sidebar' })).toBeInTheDocument()
    expect(
      within(screen.getByRole('main')).getByRole('heading', { name: 'Dashboard' }),
    ).toBeInTheDocument()
  })

  it('shows "Not built yet" inside the layout for an unbuilt page', () => {
    renderAt('/items/snippets')

    expect(
      within(screen.getByRole('main')).getByRole('heading', { name: 'Not built yet' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /^Snippets/ })).toHaveAttribute('aria-current', 'page')
  })

  it('collapses and expands the sidebar', () => {
    renderAt('/dashboard')

    fireEvent.click(screen.getByRole('button', { name: 'Collapse sidebar' }))

    expect(screen.getByRole('button', { name: 'Expand sidebar' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Snippets' })).not.toHaveTextContent('24')

    fireEvent.click(screen.getByRole('button', { name: 'Expand sidebar' }))

    expect(screen.getByRole('button', { name: 'Collapse sidebar' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /^Snippets/ })).toHaveTextContent('24')
  })

  it('opens the drawer from the menu button and closes it when a link is clicked', async () => {
    renderAt('/dashboard')

    fireEvent.click(screen.getByRole('button', { name: 'Open navigation' }))
    const drawer = screen.getByRole('dialog', { name: 'Navigation' })
    fireEvent.click(within(drawer).getByRole('link', { name: /^Prompts/ }))

    expect(await screen.findByRole('heading', { name: 'Not built yet' })).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('opens the user menu with Profile, Settings and Sign out', async () => {
    renderAt('/dashboard')

    // Radix opens menus on a pointer press; the keyboard path works the same in jsdom.
    fireEvent.keyDown(screen.getByRole('button', { name: /John Doe/ }), { key: 'Enter' })

    expect(await screen.findByRole('menuitem', { name: 'Profile' })).toHaveAttribute(
      'href',
      '/profile',
    )
    expect(screen.getByRole('menuitem', { name: 'Settings' })).toHaveAttribute('href', '/settings')
    expect(screen.getByRole('menuitem', { name: 'Sign out' })).toBeInTheDocument()
  })
})
