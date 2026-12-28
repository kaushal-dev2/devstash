import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { describe, expect, it, vi } from 'vitest'

import { CreateActions } from '@/components/layout/CreateActions'
import { NewCollectionDialogContext } from '@/hooks/useNewCollectionDialog'
import { NewItemDialogContext } from '@/hooks/useNewItemDialog'

// The top bar sits outside the page's route, as in the real layout.
const openNewCollection = vi.fn()

function renderAt(path: string) {
  const openNewItem = vi.fn()
  openNewCollection.mockReset()
  render(
    <NewItemDialogContext.Provider value={{ openNewItem }}>
      <NewCollectionDialogContext.Provider value={{ openNewCollection }}>
        <MemoryRouter initialEntries={[path]}>
          <CreateActions />
          <Routes>
            <Route path="*" element={null} />
          </Routes>
        </MemoryRouter>
      </NewCollectionDialogContext.Provider>
    </NewItemDialogContext.Provider>,
  )
  return openNewItem
}

describe('CreateActions', () => {
  it('opens New Item on the current items page type', () => {
    const openNewItem = renderAt('/items/notes')

    fireEvent.click(screen.getByRole('button', { name: 'New Item' }))

    expect(openNewItem).toHaveBeenCalledWith('note')
  })

  it('opens New Item with no type elsewhere', () => {
    const openNewItem = renderAt('/dashboard')

    fireEvent.click(screen.getByRole('button', { name: 'New Item' }))

    expect(openNewItem).toHaveBeenCalledWith(undefined)
  })

  it('opens New Item from the mobile menu', () => {
    const openNewItem = renderAt('/items/images')

    fireEvent.keyDown(screen.getByRole('button', { name: 'Create new' }), { key: 'Enter' })
    fireEvent.click(screen.getByRole('menuitem', { name: 'New Item' }))

    expect(openNewItem).toHaveBeenCalledWith(undefined)
  })

  it('opens New Collection from the top bar', () => {
    renderAt('/dashboard')

    fireEvent.click(screen.getByRole('button', { name: 'New Collection' }))

    expect(openNewCollection).toHaveBeenCalled()
  })
})

