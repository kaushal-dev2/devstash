import { fireEvent, render, screen } from '@testing-library/react'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { describe, expect, it, vi } from 'vitest'

import { SidebarNav } from '@/components/layout/SidebarNav'
import { MOCK_ITEM_TYPES, MOCK_SIDEBAR_COLLECTIONS } from '@/lib/mockData'

const REACT_PATTERNS = MOCK_SIDEBAR_COLLECTIONS.favorites[0]
const PYTHON_SNIPPETS = MOCK_SIDEBAR_COLLECTIONS.recents[0]

interface RenderOptions {
  path?: string
  collapsed?: boolean
  onLinkClick?: () => void
}

// SidebarNav uses NavLink, so it needs a router. Every path renders the nav.
function renderNav({ path = '/dashboard', collapsed = false, onLinkClick }: RenderOptions = {}) {
  const nav = (
    <SidebarNav
      itemTypes={MOCK_ITEM_TYPES}
      collections={MOCK_SIDEBAR_COLLECTIONS}
      collapsed={collapsed}
      onLinkClick={onLinkClick}
    />
  )
  const router = createMemoryRouter([{ path: '*', element: nav }], { initialEntries: [path] })
  render(<RouterProvider router={router} />)
}

describe('SidebarNav types', () => {
  it('links each of the 7 types to its items page', () => {
    renderNav()

    const expected = ['Snippets', 'Prompts', 'Commands', 'Notes', 'Files', 'Images', 'Links']
    for (const label of expected) {
      const link = screen.getByRole('link', { name: new RegExp(`^${label}`) })
      expect(link).toHaveAttribute('href', `/items/${label.toLowerCase()}`)
    }
    expect(screen.getByRole('link', { name: /^Snippets/ })).toHaveTextContent('24')
  })

  it('shows PRO only on Files and Images', () => {
    renderNav()

    expect(screen.getAllByText('PRO')).toHaveLength(2)
    expect(screen.getByRole('link', { name: /^Files/ })).toHaveTextContent('PRO')
    expect(screen.getByRole('link', { name: /^Images/ })).toHaveTextContent('PRO')
    expect(screen.getByRole('link', { name: /^Snippets/ })).not.toHaveTextContent('PRO')
  })

  it('keeps link names but hides counts and collections when collapsed', () => {
    renderNav({ collapsed: true })

    const snippets = screen.getByRole('link', { name: 'Snippets' })
    expect(snippets).toHaveAttribute('title', 'Snippets')
    expect(snippets).not.toHaveTextContent('24')
    expect(screen.queryByRole('button', { name: 'Collections' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /React Patterns/ })).not.toBeInTheDocument()
  })
})

describe('SidebarNav collections', () => {
  it('links favorite and recent collections, and all collections', () => {
    renderNav()

    expect(screen.getByRole('link', { name: /React Patterns/ })).toHaveAttribute(
      'href',
      `/collections/${REACT_PATTERNS.id}`,
    )
    expect(screen.getByRole('link', { name: /Python Snippets/ })).toHaveAttribute(
      'href',
      `/collections/${PYTHON_SNIPPETS.id}`,
    )
    expect(screen.getByRole('link', { name: 'View all collections' })).toHaveAttribute(
      'href',
      '/collections',
    )
  })

  it('folds and unfolds the Collections section', () => {
    renderNav()
    const toggle = screen.getByRole('button', { name: 'Collections' })
    expect(toggle).toHaveAttribute('aria-expanded', 'true')

    fireEvent.click(toggle)

    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('link', { name: /React Patterns/ })).not.toBeInTheDocument()

    fireEvent.click(toggle)

    expect(screen.getByRole('link', { name: /React Patterns/ })).toBeInTheDocument()
  })
})

describe('SidebarNav links', () => {
  it('calls onLinkClick when a link is clicked', () => {
    const onLinkClick = vi.fn()
    renderNav({ onLinkClick })

    fireEvent.click(screen.getByRole('link', { name: /^Notes/ }))

    expect(onLinkClick).toHaveBeenCalledOnce()
  })

  it('marks the current type as the current page', () => {
    renderNav({ path: '/items/snippets' })

    expect(screen.getByRole('link', { name: /^Snippets/ })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: /^Prompts/ })).not.toHaveAttribute('aria-current')
  })

  it('marks a collection, but not "View all collections", on its page', () => {
    renderNav({ path: `/collections/${REACT_PATTERNS.id}` })

    expect(screen.getByRole('link', { name: /React Patterns/ })).toHaveAttribute(
      'aria-current',
      'page',
    )
    expect(screen.getByRole('link', { name: 'View all collections' })).not.toHaveAttribute(
      'aria-current',
    )
  })
})
