import { act, fireEvent, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { ApiError, apiGet } from '@/api/client'
import { ItemDrawer } from '@/components/items/ItemDrawer'
import { renderWithQueryClient } from '@/test/utils'
import type { ItemDetail } from '@/types/item'

vi.mock('@/api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/api/client')>()),
  apiGet: vi.fn(),
}))

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

const apiGetMock = vi.mocked(apiGet)

function makeDetail(overrides: Partial<ItemDetail> = {}): ItemDetail {
  return {
    id: 'item-1',
    title: 'useAuth Hook',
    description: 'Custom authentication hook',
    content: 'export function useAuth() {}',
    url: '',
    is_favorite: true,
    is_pinned: true,
    item_type: { name: 'snippet', icon: 'Code', color: '#3b82f6' },
    tags: ['react', 'auth'],
    updated_at: '2026-01-20T10:00:00Z',
    content_type: 'TEXT',
    language: 'typescript',
    collections: [{ id: 'col-1', name: 'React Patterns' }],
    created_at: '2026-01-15T10:00:00Z',
    ...overrides,
  }
}

function renderDrawer(itemId: string | null = 'item-1', onClose = vi.fn()) {
  renderWithQueryClient(
    <MemoryRouter>
      <ItemDrawer itemId={itemId} onClose={onClose} />
    </MemoryRouter>,
  )
  return onClose
}

let writeText: ReturnType<typeof vi.fn>

beforeEach(() => {
  writeText = vi.fn().mockResolvedValue(undefined)
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
})

afterEach(() => {
  apiGetMock.mockReset()
  Reflect.deleteProperty(navigator, 'clipboard')
})

describe('ItemDrawer', () => {
  it('is closed without an item id', () => {
    renderDrawer(null)

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(apiGetMock).not.toHaveBeenCalled()
  })

  it('shows placeholders while the item loads', async () => {
    apiGetMock.mockReturnValue(new Promise(() => {}))
    renderDrawer()

    expect(await screen.findByRole('dialog', { name: 'Loading item' })).toBeInTheDocument()
    expect(screen.getByTestId('drawer-skeleton')).toBeInTheDocument()
  })

  it('shows every section of a snippet', async () => {
    apiGetMock.mockResolvedValue(makeDetail())
    renderDrawer()

    const drawer = await screen.findByRole('dialog', { name: 'useAuth Hook' })
    expect(apiGetMock).toHaveBeenCalledWith('/api/items/item-1/')
    expect(within(drawer).getByText('Snippets')).toBeInTheDocument()
    expect(within(drawer).getByText('typescript')).toBeInTheDocument()
    expect(within(drawer).getByText('Pinned')).toBeInTheDocument()
    expect(within(drawer).getByText('Favorite')).toBeInTheDocument()
    expect(within(drawer).getByText('Custom authentication hook')).toBeInTheDocument()
    expect(within(drawer).getByText('export function useAuth() {}').tagName).toBe('CODE')
    expect(within(drawer).getByText('react')).toBeInTheDocument()
    expect(within(drawer).getByText('React Patterns')).toBeInTheDocument()
    expect(within(drawer).getByText('15 January 2026')).toBeInTheDocument()
    expect(within(drawer).getByText('20 January 2026')).toBeInTheDocument()
    expect(within(drawer).queryByRole('heading', { name: 'URL' })).not.toBeInTheDocument()
  })

  it('shows a link with its URL and leaves out empty sections', async () => {
    apiGetMock.mockResolvedValue(
      makeDetail({
        title: 'Tailwind docs',
        description: '',
        content: '',
        url: 'https://tailwindcss.com/docs',
        content_type: 'URL',
        language: '',
        is_pinned: false,
        is_favorite: false,
        tags: [],
        collections: [],
        item_type: { name: 'link', icon: 'Link', color: '#10b981' },
      }),
    )
    renderDrawer()

    const drawer = await screen.findByRole('dialog', { name: 'Tailwind docs' })
    const link = within(drawer).getByRole('link', { name: 'https://tailwindcss.com/docs' })
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
    for (const heading of ['Description', 'Content', 'Tags', 'Collections']) {
      expect(within(drawer).queryByRole('heading', { name: heading })).not.toBeInTheDocument()
    }
    expect(within(drawer).getByRole('heading', { name: 'Details' })).toBeInTheDocument()
  })

  it('shows a note as formatted Markdown', async () => {
    apiGetMock.mockResolvedValue(
      makeDetail({
        content: '# Standup\n\n- done',
        item_type: { name: 'note', icon: 'StickyNote', color: '#fde047' },
      }),
    )
    renderDrawer()

    const drawer = await screen.findByRole('dialog', { name: 'useAuth Hook' })
    // The first lazy load of react-markdown in a test run can take over a second.
    expect(
      await within(drawer).findByRole('heading', { name: 'Standup' }, { timeout: 5000 }),
    ).toBeInTheDocument()
    expect(within(drawer).getByText('done').tagName).toBe('LI')
    expect(within(drawer).getByText('Markdown')).toBeInTheDocument()
  })

  it('copies the content', async () => {
    apiGetMock.mockResolvedValue(makeDetail())
    renderDrawer()

    const drawer = await screen.findByRole('dialog', { name: 'useAuth Hook' })
    await act(async () => {
      fireEvent.click(within(drawer).getByRole('button', { name: 'Copy' }))
    })

    expect(writeText).toHaveBeenCalledWith('export function useAuth() {}')
    expect(within(drawer).getByRole('button', { name: 'Copied' })).toBeInTheDocument()
  })

  it('says when the item no longer exists', async () => {
    apiGetMock.mockRejectedValue(new ApiError('Not found.', { status: 404 }))
    renderDrawer()

    expect(await screen.findByRole('alert')).toHaveTextContent("This item doesn't exist any more.")
  })

  it('says when the item fails to load', async () => {
    apiGetMock.mockRejectedValue(new ApiError('Server error', { status: 500 }))
    renderDrawer()

    expect(await screen.findByRole('alert')).toHaveTextContent("Couldn't load this item.")
  })

  it('asks to close from the close button', async () => {
    apiGetMock.mockResolvedValue(makeDetail())
    const onClose = renderDrawer()

    await screen.findByRole('dialog', { name: 'useAuth Hook' })
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))

    expect(onClose).toHaveBeenCalled()
  })

  it('switches to edit mode and back', async () => {
    apiGetMock.mockResolvedValue(makeDetail())
    renderDrawer()

    fireEvent.click(await screen.findByRole('button', { name: 'Edit' }))

    expect(screen.getByRole('heading', { name: 'Edit Snippet' })).toBeInTheDocument()
    expect(screen.getByLabelText('Title')).toHaveValue('useAuth Hook')

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(screen.getByRole('heading', { name: 'useAuth Hook' })).toBeInTheDocument()
  })

  it('asks before deleting', async () => {
    apiGetMock.mockResolvedValue(makeDetail())
    renderDrawer()

    fireEvent.click(await screen.findByRole('button', { name: 'Delete' }))

    expect(await screen.findByRole('alertdialog', { name: 'Delete item?' })).toBeInTheDocument()
  })

  it("shows a snippet's code read-only with its language", async () => {
    apiGetMock.mockResolvedValue(makeDetail())
    renderDrawer()

    const code = await screen.findByLabelText('useAuth Hook code')
    expect(code).toHaveValue('export function useAuth() {}')
    expect(code).toHaveAttribute('readonly')
    expect(screen.getByText('TypeScript')).toBeInTheDocument()
  })

  it('links each collection to its page and closes as it opens one', async () => {
    apiGetMock.mockResolvedValue(makeDetail())
    const onClose = renderDrawer()

    const drawer = await screen.findByRole('dialog', { name: 'useAuth Hook' })
    const link = within(drawer).getByRole('link', { name: 'React Patterns' })
    expect(link).toHaveAttribute('href', '/collections/col-1')
    fireEvent.click(link)

    expect(onClose).toHaveBeenCalled()
  })
})

