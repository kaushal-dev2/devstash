import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { ItemsPageHeader } from '@/components/items/ItemsPageHeader'
import { NewItemDialogContext } from '@/hooks/useNewItemDialog'
import { MOCK_ITEM_TYPES } from '@/lib/mockData'

function renderHeader(name: string) {
  const openNewItem = vi.fn()
  const itemType = MOCK_ITEM_TYPES.find((type) => type.name === name)!
  render(
    <NewItemDialogContext.Provider value={{ openNewItem }}>
      <ItemsPageHeader itemType={itemType} count={3} />
    </NewItemDialogContext.Provider>,
  )
  return openNewItem
}

describe('ItemsPageHeader', () => {
  it('opens the New Item dialog on its type', () => {
    const openNewItem = renderHeader('link')

    fireEvent.click(screen.getByRole('button', { name: 'New Link' }))

    expect(openNewItem).toHaveBeenCalledWith('link')
  })

  it('has a New button for uploads too', () => {
    const openNewItem = renderHeader('image')

    fireEvent.click(screen.getByRole('button', { name: 'New Image' }))

    expect(openNewItem).toHaveBeenCalledWith('image')
  })
})
