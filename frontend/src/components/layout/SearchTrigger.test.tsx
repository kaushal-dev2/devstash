import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { SearchTrigger } from '@/components/layout/SearchTrigger'
import { SearchPaletteContext } from '@/hooks/useSearchPalette'

describe('SearchTrigger', () => {
  it('opens the palette from the wide box and the phone icon', () => {
    const openSearch = vi.fn()
    render(
      <SearchPaletteContext.Provider value={{ openSearch }}>
        <SearchTrigger />
      </SearchPaletteContext.Provider>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Search items and collections' }))
    fireEvent.click(screen.getByRole('button', { name: 'Search' }))

    expect(openSearch).toHaveBeenCalledTimes(2)
  })
})
