import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { apiGet } from '@/api/client'
import { CommandPalette } from '@/components/search/CommandPalette'
import { ItemDrawerContext } from '@/hooks/useItemDrawer'
import { createQueryWrapper } from '@/test/utils'
import type { SearchResults } from '@/types/search'

vi.mock('@/api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/api/client')>()),
  apiGet: vi.fn(),
}))

const apiGetMock = vi.mocked(apiGet)

const RESULTS: SearchResults = {
  items: [
    {
      id: 'item-1',
      title: 'useAuth Hook',
      item_type: { name: 'snippet', icon: 'Code', color: '#3b82f6' },
      preview: 'Signed-in user hook',
    },
    {
      id: 'item-2',
      title: 'Hook rules',
      item_type: { name: 'note', icon: 'StickyNote', color: '#fde047' },
      preview: '',
    },
  ],
  collections: [{ id: 'col-1', name: 'React Hooks', item_count: 1 }],
}

afterEach(() => {
  apiGetMock.mockReset()
})

function renderPalette() {
  const openItem = vi.fn()
  const onOpenChange = vi.fn()
  const Wrapper = createQueryWrapper()
  render(
    <Wrapper>
      <ItemDrawerContext.Provider value={{ openItemId: null, openItem, closeItem: vi.fn() }}>
        <MemoryRouter initialEntries={['/dashboard']}>
          <Routes>
            <Route path="/dashboard" element={<CommandPalette open onOpenChange={onOpenChange} />} />
            <Route path="/collections/:id" element={<p>Collection page</p>} />
          </Routes>
        </MemoryRouter>
      </ItemDrawerContext.Provider>
    </Wrapper>,
  )
  return { openItem, onOpenChange, input: screen.getByRole('combobox') }
}

function type(input: HTMLElement, value: string) {
  fireEvent.change(input, { target: { value } })
}

describe('CommandPalette', () => {
  it('asks for 2 characters before searching', () => {
    const { input } = renderPalette()

    expect(screen.getByRole('dialog', { name: 'Search' })).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Type at least 2 characters')
    type(input, 'h')
    expect(screen.getByRole('status')).toHaveTextContent('Type at least 2 characters')
    expect(apiGetMock).not.toHaveBeenCalled()
  })

  it('shows Searching, then grouped results', async () => {
    apiGetMock.mockResolvedValue(RESULTS)
    const { input } = renderPalette()

    type(input, 'hook')

    expect(screen.getByRole('status')).toHaveTextContent('Searching…')
    expect(await screen.findByRole('option', { name: /useAuth Hook/ })).toBeInTheDocument()
    expect(apiGetMock).toHaveBeenCalledTimes(1)
    expect(apiGetMock).toHaveBeenCalledWith('/api/search/?q=hook')
    expect(screen.getByRole('group', { name: 'Items' })).toBeInTheDocument()
    expect(screen.getByRole('group', { name: 'Collections' })).toBeInTheDocument()
    expect(screen.getByText('Signed-in user hook')).toBeInTheDocument()
    expect(screen.getByRole('option', { name: /React Hooks/ })).toHaveTextContent('1 item')
  })

  it('opens the first item in the drawer on Enter', async () => {
    apiGetMock.mockResolvedValue(RESULTS)
    const { input, openItem, onOpenChange } = renderPalette()

    type(input, 'hook')
    await screen.findByRole('option', { name: /useAuth Hook/ })
    fireEvent.keyDown(input, { key: 'Enter' })

    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(openItem).toHaveBeenCalledWith('item-1')
  })

  it('moves with the arrow keys and opens a collection page', async () => {
    apiGetMock.mockResolvedValue(RESULTS)
    const { input, openItem } = renderPalette()

    type(input, 'hook')
    await screen.findByRole('option', { name: /useAuth Hook/ })
    fireEvent.keyDown(input, { key: 'ArrowDown' })
    fireEvent.keyDown(input, { key: 'ArrowDown' })
    fireEvent.keyDown(input, { key: 'Enter' })

    expect(openItem).not.toHaveBeenCalled()
    expect(await screen.findByText('Collection page')).toBeInTheDocument()
  })

  it('says when nothing matches', async () => {
    apiGetMock.mockResolvedValue({ items: [], collections: [] })
    const { input } = renderPalette()

    type(input, 'zzz')

    expect(await screen.findByText('No results found.')).toBeInTheDocument()
  })

  it('says when the search fails', async () => {
    apiGetMock.mockRejectedValue(new Error('down'))
    const { input } = renderPalette()

    type(input, 'hook')

    expect(await screen.findByText('Search failed. Try again.')).toBeInTheDocument()
  })
})
