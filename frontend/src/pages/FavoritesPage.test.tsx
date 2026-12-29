import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { apiGet } from '@/api/client'
import { ItemDrawerContext } from '@/hooks/useItemDrawer'
import { FavoritesPage } from '@/pages/FavoritesPage'
import { chooseOption, renderWithQueryClient } from '@/test/utils'
import type { Favorites } from '@/types/favorites'

vi.mock('@/api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/api/client')>()),
  apiGet: vi.fn(),
}))

const FAVORITES: Favorites = {
  items: [
    {
      id: 'item-2',
      title: 'useAuth Hook',
      item_type: { name: 'snippet', icon: 'Code', color: '#3b82f6' },
      updated_at: '2026-01-20T10:00:00Z',
    },
    {
      id: 'item-1',
      title: 'API checklist',
      item_type: { name: 'note', icon: 'StickyNote', color: '#fde047' },
      updated_at: '2026-01-10T10:00:00Z',
    },
  ],
  collections: [{ id: 'col-1', name: 'React Patterns', item_count: 1, updated_at: '2026-01-15T10:00:00Z' }],
}

function renderPage(favorites: Favorites | Promise<never> = FAVORITES) {
  vi.mocked(apiGet).mockImplementation((() =>
    favorites instanceof Promise ? favorites : Promise.resolve(favorites)) as typeof apiGet)
  const openItem = vi.fn()
  renderWithQueryClient(
    <ItemDrawerContext.Provider value={{ openItemId: null, openItem, closeItem: vi.fn() }}>
      <MemoryRouter initialEntries={['/favorites']}>
        <Routes>
          <Route path="/favorites" element={<FavoritesPage />} />
          <Route path="/collections/:id" element={<p>Collection page</p>} />
        </Routes>
      </MemoryRouter>
    </ItemDrawerContext.Provider>,
  )
  return openItem
}

function rowTitles(section: string): string[] {
  const region = screen.getByRole('region', { name: new RegExp(`^${section}`) })
  return within(region)
    .getAllByRole('listitem')
    .map((row) => row.querySelector('.truncate')?.textContent ?? '')
}

afterEach(() => {
  vi.mocked(apiGet).mockReset()
})

describe('FavoritesPage', () => {
  it('shows the total and both sections, newest first', async () => {
    renderPage()

    expect(await screen.findByText('(3)')).toBeInTheDocument()
    expect(apiGet).toHaveBeenCalledWith('/api/favorites/')
    expect(screen.getByRole('heading', { name: 'Items (2)' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Collections (1)' })).toBeInTheDocument()
    expect(rowTitles('Items')).toEqual(['useAuth Hook', 'API checklist'])
    expect(screen.getByText('1 item')).toBeInTheDocument()
  })

  it('sorts items by the picked order', async () => {
    renderPage()
    await screen.findByText('(3)')

    await chooseOption('Sort items', 'Name A–Z')
    expect(rowTitles('Items')).toEqual(['API checklist', 'useAuth Hook'])

    await chooseOption('Sort items', 'Oldest')
    expect(rowTitles('Items')).toEqual(['API checklist', 'useAuth Hook'])

    await chooseOption('Sort items', 'Newest')
    expect(rowTitles('Items')).toEqual(['useAuth Hook', 'API checklist'])

    await chooseOption('Sort items', 'Type')
    expect(rowTitles('Items')).toEqual(['API checklist', 'useAuth Hook'])
  })

  it('opens the drawer from an item row and the page from a collection row', async () => {
    const openItem = renderPage()

    fireEvent.click(await screen.findByRole('button', { name: /useAuth Hook/ }))
    expect(openItem).toHaveBeenCalledWith('item-2')

    fireEvent.click(screen.getByRole('link', { name: /React Patterns/ }))
    expect(await screen.findByText('Collection page')).toBeInTheDocument()
  })

  it('hides a section with nothing in it', async () => {
    renderPage({ ...FAVORITES, collections: [] })

    expect(await screen.findByText('(2)')).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: /^Collections/ })).not.toBeInTheDocument()
  })

  it('says when there are no favorites', async () => {
    renderPage({ items: [], collections: [] })

    expect(
      await screen.findByText('No favorites yet. Star items or collections to see them here.'),
    ).toBeInTheDocument()
  })

  it('shows a skeleton while loading', async () => {
    renderPage(new Promise(() => {}))

    await waitFor(() => expect(screen.getByRole('status', { name: 'Loading favorites' })).toBeInTheDocument())
  })
})
