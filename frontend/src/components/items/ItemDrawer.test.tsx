import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { toast } from 'sonner'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { ApiError, apiGet, apiPost } from '@/api/client'
import { ItemDrawer } from '@/components/items/ItemDrawer'
import { renderWithQueryClient } from '@/test/utils'
import type { ItemDetail } from '@/types/item'

vi.mock('@/api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/api/client')>()),
  apiGet: vi.fn(),
  apiPost: vi.fn(),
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
    file_name: '',
    file_size: null,
    expires_at: null,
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
  vi.mocked(apiPost).mockReset()
  vi.mocked(toast.success).mockReset()
  vi.mocked(toast.error).mockReset()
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
    expect(within(drawer).getByTitle('Favorite')).toBeInTheDocument()
    expect(within(drawer).getByRole('button', { name: 'Favorite' })).toHaveAttribute('aria-pressed', 'true')
    expect(within(drawer).getByRole('button', { name: 'Pin' })).toHaveAttribute('aria-pressed', 'true')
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

  it('favorites the item at once, then toasts', async () => {
    apiGetMock.mockResolvedValue(makeDetail({ is_favorite: false }))
    let answer: (value: unknown) => void = () => {}
    vi.mocked(apiPost).mockImplementation(() => new Promise((resolve) => (answer = resolve)))
    renderDrawer()
    const drawer = await screen.findByRole('dialog', { name: 'useAuth Hook' })
    const favorite = within(drawer).getByRole('button', { name: 'Favorite' })
    expect(favorite).toHaveAttribute('aria-pressed', 'false')

    fireEvent.click(favorite)

    // Optimistic: pressed before the server answers.
    await waitFor(() => expect(favorite).toHaveAttribute('aria-pressed', 'true'))
    expect(apiPost).toHaveBeenCalledWith('/api/items/item-1/toggle-favorite/')
    await act(async () => answer({ is_favorite: true }))
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Added to favorites'))
  })

  it('unpins the item, and pins it back when the request fails', async () => {
    apiGetMock.mockResolvedValue(makeDetail({ is_pinned: true }))
    vi.mocked(apiPost).mockRejectedValue(new ApiError('Server error', { status: 500 }))
    renderDrawer()
    const drawer = await screen.findByRole('dialog', { name: 'useAuth Hook' })
    const pin = within(drawer).getByRole('button', { name: 'Pin' })

    fireEvent.click(pin)

    await waitFor(() => expect(toast.error).toHaveBeenCalled())
    expect(apiPost).toHaveBeenCalledWith('/api/items/item-1/toggle-pin/')
    expect(pin).toHaveAttribute('aria-pressed', 'true')
  })
})

describe('ItemDrawer for uploads', () => {
  function makeUpload(type: 'file' | 'image', msLeft = 42.5 * 60_000): ItemDetail {
    return makeDetail({
      title: 'Login page',
      content: '',
      language: '',
      content_type: 'FILE',
      item_type: { name: type, icon: 'File', color: '#6b7280' },
      file_name: type === 'image' ? 'login.png' : 'notes.pdf',
      file_size: 2048,
      expires_at: new Date(Date.now() + msLeft).toISOString(),
    })
  }

  it('shows an image with its name, size and time left', async () => {
    apiGetMock.mockResolvedValue(makeUpload('image'))
    renderDrawer()

    const drawer = await screen.findByRole('dialog', { name: 'Login page' })
    expect(within(drawer).getByRole('img', { name: 'Login page' })).toHaveAttribute(
      'src',
      '/api/items/item-1/download/',
    )
    expect(within(drawer).getByText('login.png')).toBeInTheDocument()
    expect(within(drawer).getByText('2 KB')).toBeInTheDocument()
    expect(within(drawer).getByText('Deletes in 42 min')).toBeInTheDocument()
  })

  it('offers Download instead of Copy, and no preview for a file', async () => {
    apiGetMock.mockResolvedValue(makeUpload('file'))
    renderDrawer()

    const drawer = await screen.findByRole('dialog', { name: 'Login page' })
    expect(within(drawer).getByRole('link', { name: 'Download' })).toHaveAttribute(
      'href',
      '/api/items/item-1/download/',
    )
    expect(within(drawer).queryByRole('button', { name: 'Copy' })).not.toBeInTheDocument()
    expect(within(drawer).queryByRole('img')).not.toBeInTheDocument()
    expect(within(drawer).getByText('notes.pdf')).toBeInTheDocument()
  })

  it('edits an upload without a Content field', async () => {
    apiGetMock.mockResolvedValue(makeUpload('file'))
    renderDrawer()

    fireEvent.click(await screen.findByRole('button', { name: 'Edit' }))

    expect(screen.getByLabelText('Tags')).toBeInTheDocument()
    expect(screen.getByLabelText('Collections')).toBeInTheDocument()
    expect(screen.queryByText('Content')).not.toBeInTheDocument()
  })

  it('says the item is gone when it expires while open', async () => {
    // Expired already, so the refetch comes as soon as the 2 second wait is over.
    apiGetMock.mockResolvedValueOnce(makeUpload('image', -1_500))
    apiGetMock.mockRejectedValue(new ApiError('Not found.', { status: 404 }))
    renderDrawer()
    await screen.findByRole('dialog', { name: 'Login page' })

    expect(
      await screen.findByRole('dialog', { name: 'Item not found' }, { timeout: 3_000 }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
  })
})
