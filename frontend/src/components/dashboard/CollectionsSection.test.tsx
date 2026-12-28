import { render, screen } from '@testing-library/react'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { describe, expect, it } from 'vitest'

import { CollectionsSection } from '@/components/dashboard/CollectionsSection'
import { MOCK_DASHBOARD } from '@/lib/mockData'
import type { DashboardCollection } from '@/types/collection'

const COLLECTIONS = MOCK_DASHBOARD.collections

// The cards are links, so they need a router.
function renderSection(collections: DashboardCollection[]): void {
  const router = createMemoryRouter([
    { path: '/', element: <CollectionsSection collections={collections} /> },
  ])
  render(<RouterProvider router={router} />)
}

describe('CollectionsSection', () => {
  it('links each card to its collection, and "View all" to all collections', () => {
    renderSection(COLLECTIONS)

    for (const collection of COLLECTIONS) {
      expect(screen.getByRole('link', { name: new RegExp(`^${collection.name}`) })).toHaveAttribute(
        'href',
        `/collections/${collection.id}`,
      )
    }
    expect(screen.getByRole('link', { name: 'View all' })).toHaveAttribute('href', '/collections')
  })

  it('names favorites as favorites', () => {
    renderSection(COLLECTIONS)

    expect(screen.getByRole('link', { name: 'React Patterns (favorite)' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Python Snippets' })).toBeInTheDocument()
  })

  it('says "1 item" for one item and "N items" otherwise', () => {
    const single = { ...COLLECTIONS[0], id: 'single', name: 'Single', item_count: 1 }
    renderSection([single, COLLECTIONS[1]])

    expect(screen.getByText('1 item')).toBeInTheDocument()
    expect(screen.getByText('8 items')).toBeInTheDocument()
  })

  it('says so when there are no collections', () => {
    renderSection([])

    expect(screen.getByText('No collections yet.')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /Patterns/ })).not.toBeInTheDocument()
  })
})
