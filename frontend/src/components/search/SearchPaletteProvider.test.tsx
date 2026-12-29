import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'

import { SearchPaletteProvider } from '@/components/search/SearchPaletteProvider'
import { createQueryWrapper } from '@/test/utils'

vi.mock('@/api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/api/client')>()),
  apiGet: vi.fn(),
}))

function renderProvider() {
  const Wrapper = createQueryWrapper()
  render(
    <Wrapper>
      <MemoryRouter>
        <SearchPaletteProvider>
          <div className="monaco-editor">
            <textarea aria-label="Code" />
          </div>
        </SearchPaletteProvider>
      </MemoryRouter>
    </Wrapper>,
  )
}

describe('SearchPaletteProvider', () => {
  it.each([{ ctrlKey: true }, { metaKey: true }])('opens on %o + K', (modifier) => {
    renderProvider()

    fireEvent.keyDown(document, { key: 'k', ...modifier })

    expect(screen.getByRole('dialog', { name: 'Search' })).toBeInTheDocument()
  })

  it('leaves Ctrl+K inside Monaco alone', () => {
    renderProvider()

    fireEvent.keyDown(screen.getByLabelText('Code'), { key: 'k', ctrlKey: true })

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('ignores K without a modifier, and Ctrl+Shift+K', () => {
    renderProvider()

    fireEvent.keyDown(document, { key: 'k' })
    fireEvent.keyDown(document, { key: 'K', ctrlKey: true, shiftKey: true })

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('starts each opening with an empty input', async () => {
    renderProvider()

    fireEvent.keyDown(document, { key: 'k', ctrlKey: true })
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'hook' } })
    fireEvent.keyDown(screen.getByRole('combobox'), { key: 'Escape' })
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    fireEvent.keyDown(document, { key: 'k', ctrlKey: true })

    expect(screen.getByRole('combobox')).toHaveValue('')
  })
})
