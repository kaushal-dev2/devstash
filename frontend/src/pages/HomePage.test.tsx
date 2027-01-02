import { fireEvent, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { ApiError, apiGet } from '@/api/client'
import { HomePage } from '@/pages/HomePage'
import { mockApiGetByPath, mockApiGetPending, NO_SESSION, SESSION_URL } from '@/test/apiMocks'
import { renderWithQueryClient } from '@/test/utils'

vi.mock('@/api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/api/client')>()),
  apiGet: vi.fn(),
}))

const SIGNED_OUT_VISITOR = { [SESSION_URL]: NO_SESSION }

afterEach(() => {
  vi.mocked(apiGet).mockReset()
})

function renderHomePage(failures: Record<string, ApiError> = SIGNED_OUT_VISITOR): void {
  mockApiGetByPath(failures)
  renderWithQueryClient(
    <MemoryRouter>
      <HomePage />
    </MemoryRouter>,
  )
}

function linkTargets(name: string): (string | null)[] {
  return screen.getAllByRole('link', { name }).map((link) => link.getAttribute('href'))
}

describe('HomePage', () => {
  it('shows every section', () => {
    renderHomePage()

    const headings = [
      'Stop Losing Your Developer Knowledge',
      'Everything You Need, One Place',
      'AI-Powered Productivity',
      'Simple, Transparent Pricing',
      'Ready to Organize Your Developer Knowledge?',
    ]
    for (const name of headings) {
      expect(screen.getByRole('heading', { name })).toBeInTheDocument()
    }
    expect(screen.getByText('Coming soon')).toBeInTheDocument()
  })

  it('shows the prices and limits from the API, in rupees', async () => {
    renderHomePage()

    const pro = await screen.findByRole('region', { name: 'Pro' })
    expect(within(pro).getByText('₹1,000')).toBeInTheDocument()
    const free = screen.getByRole('region', { name: 'Free' })
    expect(within(free).getByText('50 items')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Pro', level: 3 })).toBeInTheDocument()
  })

  it('holds the place of the plans while they load', () => {
    mockApiGetPending()
    renderWithQueryClient(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>,
    )

    expect(screen.getByText('Loading plans…')).toBeInTheDocument()
    expect(screen.queryByText(/Couldn't load/)).not.toBeInTheDocument()
  })

  it('sends a signed-out visitor to register or sign in', async () => {
    renderHomePage()
    await screen.findByRole('region', { name: 'Pro' })

    expect(linkTargets('Sign In')).toEqual(['/sign-in'])
    expect(linkTargets('Get Started')).toEqual(['/register', '/register', '/register'])
    expect(linkTargets('Get Started Free')).toEqual(['/register', '/register'])
    expect(screen.queryByRole('link', { name: 'Go to dashboard' })).not.toBeInTheDocument()
  })

  it('sends a signed-in user into the app', async () => {
    renderHomePage({})
    await screen.findByRole('link', { name: 'See your usage' })

    expect(linkTargets('Go to dashboard')).toEqual(['/dashboard', '/dashboard', '/dashboard'])
    expect(linkTargets('See your usage')).toEqual(['/upgrade'])
    expect(linkTargets('See Pro in the app')).toEqual(['/upgrade'])
    expect(screen.queryByRole('link', { name: 'Sign In' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /Get Started/ })).not.toBeInTheDocument()
  })

  it('keeps the rest of the page when the API is down', async () => {
    const down = new ApiError('Server error', { status: 500 })
    renderHomePage({ [SESSION_URL]: down, '/api/billing/plans/': down })

    expect(await screen.findByText("Couldn't load the plans. Try again later.")).toBeInTheDocument()
    expect(screen.queryByText('Loading plans…')).not.toBeInTheDocument()
    expect(linkTargets('Get Started Free')).toEqual(['/register', '/register'])
    expect(screen.getByRole('heading', { name: 'Code Snippets' })).toBeInTheDocument()
  })

  it('goes to the section named in the address', () => {
    window.location.hash = '#pricing'
    const scrollIntoView = vi.spyOn(Element.prototype, 'scrollIntoView')
    renderHomePage()

    expect(scrollIntoView.mock.contexts).toEqual([document.getElementById('pricing')])
    scrollIntoView.mockRestore()
    window.location.hash = ''
  })

  it('has no dead links', () => {
    renderHomePage()

    for (const link of screen.getAllByRole('link')) {
      const href = link.getAttribute('href') ?? ''
      expect(href).not.toBe('#')
      if (href.startsWith('#')) expect(document.getElementById(href.slice(1))).not.toBeNull()
    }
  })

  it('opens the phone menu, and closes it from a link or with Escape', () => {
    renderHomePage()
    const nav = screen.getByRole('navigation', { name: 'Main' })
    const featureLinks = () => within(nav).getAllByRole('link', { name: 'Features' })

    fireEvent.click(screen.getByRole('button', { name: 'Open menu' }))
    expect(featureLinks()).toHaveLength(2)
    fireEvent.click(featureLinks()[1])
    expect(featureLinks()).toHaveLength(1)

    fireEvent.click(screen.getByRole('button', { name: 'Open menu' }))
    fireEvent.keyDown(featureLinks()[1], { key: 'Escape' })
    expect(featureLinks()).toHaveLength(1)
    expect(screen.getByRole('button', { name: 'Open menu' })).toHaveFocus()
  })
})
