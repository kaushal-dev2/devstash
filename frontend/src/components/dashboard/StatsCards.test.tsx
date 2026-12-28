import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { StatsCards } from '@/components/dashboard/StatsCards'

describe('StatsCards', () => {
  it('shows each stat with its label', () => {
    render(
      <StatsCards
        stats={{ total_items: 85, total_collections: 6, favorite_items: 4, favorite_collections: 3 }}
      />,
    )

    const expected: [string, string][] = [
      ['Total Items', '85'],
      ['Collections', '6'],
      ['Favorite Items', '4'],
      ['Favorite Collections', '3'],
    ]
    for (const [label, value] of expected) {
      // The number sits right before its label in the same card.
      expect(screen.getByText(label).previousElementSibling).toHaveTextContent(value)
    }
  })
})
