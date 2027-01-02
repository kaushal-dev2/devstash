import { fireEvent, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { ItemCard } from '@/components/dashboard/ItemCard'
import { FileRow } from '@/components/items/FileRow'
import { ImageCard } from '@/components/items/ImageCard'
import { ItemDrawerContext } from '@/hooks/useItemDrawer'
import { MOCK_DASHBOARD } from '@/lib/mockData'
import { renderWithQueryClient } from '@/test/utils'
import type { ItemSummary } from '@/types/item'

const ITEM: ItemSummary = {
  ...MOCK_DASHBOARD.recent_items[0],
  id: 'up-1',
  title: 'Login page',
  is_pinned: true,
  file_name: 'login.png',
  file_size: 2048,
  expires_at: new Date(Date.now() + 30_000).toISOString(),
}

function renderView(View: typeof ImageCard) {
  const openItem = vi.fn()
  const view = renderWithQueryClient(
    <ItemDrawerContext.Provider value={{ openItem, openItemId: null, closeItem: vi.fn() }}>
      <View item={ITEM} />
    </ItemDrawerContext.Provider>,
  )
  return { openItem, ...view }
}

describe.each([
  ['ImageCard', ImageCard],
  ['FileRow', FileRow],
  ['ItemCard', ItemCard],
])('%s', (_name, View) => {
  it('shows the marks and the last minute, and opens the drawer', () => {
    const { openItem } = renderView(View)

    expect(screen.getByText('Pinned')).toBeInTheDocument()
    expect(screen.getByText('Deletes in under a minute')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Open Login page' }))

    expect(openItem).toHaveBeenCalledWith('up-1')
  })
})

describe('ImageCard', () => {
  it('shows a placeholder when the image fails to load', () => {
    const { container } = renderView(ImageCard)

    fireEvent.error(container.querySelector('img')!)

    expect(screen.getByText("Couldn't load the image")).toBeInTheDocument()
    expect(container.querySelector('img')).not.toBeInTheDocument()
  })
})
