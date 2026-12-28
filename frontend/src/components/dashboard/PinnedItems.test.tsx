import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { PinnedItems } from '@/components/dashboard/PinnedItems'
import { MOCK_DASHBOARD } from '@/lib/mockData'

const ITEMS = MOCK_DASHBOARD.recent_items.slice(0, 2)

describe('PinnedItems', () => {
  it('shows the heading and a card per item', () => {
    render(<PinnedItems items={ITEMS} />)

    expect(screen.getByRole('heading', { name: 'Pinned' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: ITEMS[0].title })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: ITEMS[1].title })).toBeInTheDocument()
  })

  it('renders nothing when there are no items', () => {
    const { container } = render(<PinnedItems items={[]} />)

    expect(container).toBeEmptyDOMElement()
  })
})
