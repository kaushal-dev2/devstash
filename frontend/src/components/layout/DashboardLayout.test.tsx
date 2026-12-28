import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { apiDelete, apiGet } from '@/api/client'
import { MOCK_DASHBOARD } from '@/lib/mockData'
import { routes } from '@/router'
import { mockApiGetByPath, NO_SESSION, SESSION_URL, SIGNED_OUT } from '@/test/apiMocks'
import { renderWithQueryClient } from '@/test/utils'

vi.mock('@/api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/api/client')>()),
  apiGet: vi.fn(),
  apiDelete: vi.fn(),
}))

beforeEach(() => {
  mockApiGetByPath()
})

afterEach(() => {
  vi.mocked(apiGet).mockReset()
  vi.mocked(apiDelete).mockReset()
})

// The app's real routes, so these tests cover the layout route too.
// Tests load no CSS, so the desktop sidebar is always in the page here.
// The API is mocked with the mock data, so the sidebar shows its counts.
function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  renderWithQueryClient(<RouterProvider router={router} />)
  return router
}

async function openUserMenu(): Promise<void> {
  // Radix opens menus on a pointer press; the keyboard path works the same in jsdom.
  fireEvent.keyDown(await screen.findByRole('button', { name: /demo@devstash.io/ }), {
    key: 'Enter',
  })
}

describe('DashboardLayout', () => {
  it('wraps /dashboard in the top bar and the sidebar', async () => {
    renderAt('/dashboard')

    expect(await screen.findByRole('banner')).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'Sidebar' })).toBeInTheDocument()
    expect(
      within(screen.getByRole('main')).getByRole('heading', { name: 'Dashboard' }),
    ).toBeInTheDocument()
  })

  it('shows "Not built yet" inside the layout for an unbuilt page', async () => {
    renderAt('/favorites')

    expect(
      within(await screen.findByRole('main')).getByRole('heading', { name: 'Not built yet' }),
    ).toBeInTheDocument()
  })

  it('marks the open type page in the sidebar', async () => {
    renderAt('/items/snippets')

    expect(
      await within(await screen.findByRole('main')).findByRole('heading', { name: 'Snippets' }),
    ).toBeInTheDocument()
    expect(await screen.findByRole('link', { name: /^Snippets/ })).toHaveAttribute(
      'aria-current',
      'page',
    )
  })

  it('shows the type counts and collections from the API', async () => {
    renderAt('/dashboard')

    expect(await screen.findByRole('link', { name: /^Snippets/ })).toHaveTextContent('24')
    const sidebar = screen.getByRole('navigation', { name: 'Sidebar' })
    expect(within(sidebar).getByRole('link', { name: /React Patterns/ })).toBeInTheDocument()
    expect(vi.mocked(apiGet)).toHaveBeenCalledWith('/api/item-types/')
    expect(vi.mocked(apiGet)).toHaveBeenCalledWith('/api/collections/sidebar/')
  })

  it('still renders the sidebar when its data fails to load', async () => {
    mockApiGetByPath({
      '/api/dashboard/': SIGNED_OUT,
      '/api/item-types/': SIGNED_OUT,
      '/api/collections/sidebar/': SIGNED_OUT,
    })
    renderAt('/dashboard')

    expect(await screen.findByText("You're signed out.")).toBeInTheDocument()
    const sidebar = screen.getByRole('navigation', { name: 'Sidebar' })
    expect(within(sidebar).getByText('Types')).toBeInTheDocument()
    expect(within(sidebar).queryByRole('link', { name: /^Snippets/ })).not.toBeInTheDocument()
  })

  it('collapses and expands the sidebar', async () => {
    renderAt('/dashboard')
    await screen.findByRole('link', { name: /^Snippets/ })

    fireEvent.click(screen.getByRole('button', { name: 'Collapse sidebar' }))

    expect(screen.getByRole('button', { name: 'Expand sidebar' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Snippets' })).not.toHaveTextContent('24')

    fireEvent.click(screen.getByRole('button', { name: 'Expand sidebar' }))

    expect(screen.getByRole('button', { name: 'Collapse sidebar' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /^Snippets/ })).toHaveTextContent('24')
  })

  it('opens the drawer from the menu button and closes it when a link is clicked', async () => {
    renderAt('/dashboard')

    await screen.findByRole('link', { name: /^Prompts/ })
    fireEvent.click(screen.getByRole('button', { name: 'Open navigation' }))
    const drawer = screen.getByRole('dialog', { name: 'Navigation' })
    fireEvent.click(within(drawer).getByRole('link', { name: /^Prompts/ }))

    expect(await screen.findByRole('heading', { name: 'Prompts' })).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('opens an item in the drawer, closes it with Escape and refocuses the card', async () => {
    const item = MOCK_DASHBOARD.recent_items[0]
    const detail = { ...item, content_type: 'TEXT', language: '', collections: [], created_at: item.updated_at }
    const fallback = vi.mocked(apiGet).getMockImplementation()!
    vi.mocked(apiGet).mockImplementation(((path: string) =>
      path === `/api/items/${item.id}/` ? Promise.resolve(detail) : fallback(path)) as typeof apiGet)
    renderAt('/dashboard')

    // The item can show in both Pinned and Recent; either card opens the same item.
    const card = (await screen.findAllByRole('button', { name: `Open ${item.title}` }))[0]
    card.focus()
    fireEvent.click(card)

    const drawer = await screen.findByRole('dialog', { name: item.title })
    expect(within(drawer).getByRole('heading', { name: 'Details' })).toBeInTheDocument()
    fireEvent.keyDown(drawer, { key: 'Escape' })
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    // Focus goes back to the card that opened the drawer.
    await waitFor(() => expect(card).toHaveFocus())
  })

  it('opens the user menu with Profile, Settings and Sign out', async () => {
    renderAt('/dashboard')

    await openUserMenu()

    expect(await screen.findByRole('menuitem', { name: 'Profile' })).toHaveAttribute(
      'href',
      '/profile',
    )
    expect(screen.getByRole('menuitem', { name: 'Settings' })).toHaveAttribute('href', '/settings')
    expect(screen.getByRole('menuitem', { name: 'Sign out' })).toBeInTheDocument()
  })

  it("shows the signed-in user's email in the user menu button", async () => {
    renderAt('/dashboard')

    const button = await screen.findByRole('button', { name: /demo@devstash.io/ })
    expect(button).toHaveTextContent('D') // the avatar: the email's first letter
  })

  it('signs out, forgets the data and lands on a plain /sign-in', async () => {
    vi.mocked(apiDelete).mockRejectedValue(NO_SESSION) // allauth's 401 means "signed out"
    const router = renderAt('/dashboard')
    await openUserMenu()
    mockApiGetByPath({ [SESSION_URL]: NO_SESSION })

    fireEvent.click(await screen.findByRole('menuitem', { name: 'Sign out' }))

    expect(await screen.findByRole('heading', { name: 'Sign in to DevStash' })).toBeInTheDocument()
    expect(apiDelete).toHaveBeenCalledWith(SESSION_URL)
    expect(router.state.location.pathname).toBe('/sign-in')
    expect(router.state.location.search).toBe('')
  })

  it('shows "Signing out…" and disables the item while signing out', async () => {
    vi.mocked(apiDelete).mockReturnValue(new Promise(() => {}))
    renderAt('/dashboard')
    await openUserMenu()

    fireEvent.click(await screen.findByRole('menuitem', { name: 'Sign out' }))

    const item = await screen.findByRole('menuitem', { name: 'Signing out…' })
    expect(item).toHaveAttribute('aria-disabled', 'true')
  })
})
