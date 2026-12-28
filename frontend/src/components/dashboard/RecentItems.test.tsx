import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { RecentItems } from '@/components/dashboard/RecentItems'
import { MOCK_DASHBOARD } from '@/lib/mockData'

const ITEMS = MOCK_DASHBOARD.recent_items.slice(0, 2)

describe('RecentItems', () => {
  it('shows the heading and a card per item', () => {
    render(<RecentItems items={ITEMS} />)

    expect(screen.getByRole('heading', { name: 'Recent Items' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: ITEMS[0].title })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: ITEMS[1].title })).toBeInTheDocument()
  })

  it('renders nothing when there are no items', () => {
    const { container } = render(<RecentItems items={[]} />)

    expect(container).toBeEmptyDOMElement()
  })
})
