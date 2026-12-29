import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { toast } from 'sonner'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { ApiError, apiDelete, apiGet, apiPatch, apiPost } from '@/api/client'
import { MOCK_DASHBOARD } from '@/lib/mockData'
import { routes } from '@/router'
import { mockApiGetByPath } from '@/test/apiMocks'
import { collectionsPage, MOCK_COLLECTION } from '@/test/collectionMocks'
import { renderWithQueryClient } from '@/test/utils'
import type { PaginatedItems } from '@/types/item'

vi.mock('@/api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/api/client')>()),
  apiGet: vi.fn(),
  apiPatch: vi.fn(),
  apiDelete: vi.fn(),
  apiPost: vi.fn(),
}))

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

const ITEMS: PaginatedItems = {
  count: 2,
  total_pages: 1,
  next: null,
  previous: null,
  results: MOCK_DASHBOARD.recent_items.slice(0, 2),
}

/** The app's mocks plus collection answers, by path with any further query
 * parameters (so '/api/collections/' isn't '/api/collections/sidebar/'). A value
 * that's an ApiError rejects. */
function mockCollections(responses: Record<string, unknown>): void {
  mockApiGetByPath()
  const fallback = vi.mocked(apiGet).getMockImplementation()!
  vi.mocked(apiGet).mockImplementation(((path: string) => {
    const match = Object.keys(responses).find(
      (key) => path === key || path.startsWith(key + (key.includes('?') ? '&' : '?')),
    )
    if (!match) return fallback(path)
    const value = responses[match]
    return value instanceof ApiError ? Promise.reject(value) : Promise.resolve(value)
  }) as typeof apiGet)
}

function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  renderWithQueryClient(<RouterProvider router={router} />)
  return router
}

beforeEach(() => {
  Element.prototype.scrollTo = vi.fn()
})

afterEach(() => {
  vi.mocked(apiGet).mockReset()
  vi.mocked(apiPatch).mockReset()
  vi.mocked(apiDelete).mockReset()
  vi.mocked(apiPost).mockReset()
  vi.mocked(toast.success).mockReset()
})

describe('CollectionsPage', () => {
  it('shows the count and a card per collection', async () => {
    mockCollections({ '/api/collections/': collectionsPage() })
    renderAt('/collections')

    const main = await screen.findByRole('main')
    expect(await within(main).findByRole('heading', { name: 'Collections' })).toBeInTheDocument()
    expect(await within(main).findByText('(2)')).toBeInTheDocument()
    expect(within(main).getByRole('link', { name: 'React Patterns (favorite)' })).toHaveAttribute(
      'href',
      '/collections/col-1',
    )
    expect(within(main).getByRole('link', { name: 'Python' })).toBeInTheDocument()
  })

  it('says when there are none', async () => {
    mockCollections({ '/api/collections/': collectionsPage({ count: 0, results: [] }) })
    renderAt('/collections')

    expect(await screen.findByText('No collections yet. Create your first one!')).toBeInTheDocument()
  })

  it('asks for the page in the URL and links the pages', async () => {
    mockCollections({ '/api/collections/': collectionsPage({ count: 22, total_pages: 2 }) })
    renderAt('/collections?page=2')

    expect(await screen.findByRole('navigation', { name: /pagination/i })).toBeInTheDocument()
    expect(vi.mocked(apiGet)).toHaveBeenCalledWith('/api/collections/?page=2')
  })
})

describe('CollectionPage', () => {
  function mockOne(collection: unknown = MOCK_COLLECTION, items: unknown = ITEMS) {
    mockCollections({ '/api/collections/col-1/': collection, '/api/items/?collection=col-1': items })
  }

  it('shows the header and the items', async () => {
    mockOne()
    renderAt('/collections/col-1')

    const main = await screen.findByRole('main')
    expect(await within(main).findByRole('heading', { name: 'React Patterns' })).toBeInTheDocument()
    expect(within(main).getByText('(3 items)')).toBeInTheDocument()
    expect(within(main).getByText('Hooks and components')).toBeInTheDocument()
    expect(within(main).getByRole('list', { name: 'Item types' })).toHaveTextContent('2 Snippets')
    expect(within(main).getByRole('button', { name: 'Favorite' })).toHaveAttribute('aria-pressed', 'true')
    expect(await within(main).findByRole('button', { name: `Open ${ITEMS.results[0].title}` })).toBeInTheDocument()
  })

  it('shows a skeleton while the collection loads', async () => {
    mockOne()
    const answer = vi.mocked(apiGet).getMockImplementation()!
    vi.mocked(apiGet).mockImplementation(((path: string) =>
      path === '/api/collections/col-1/' ? new Promise(() => {}) : answer(path)) as typeof apiGet)
    renderAt('/collections/col-1')

    expect(await screen.findByRole('status', { name: 'Loading collection' })).toBeInTheDocument()
  })

  it('says when the collection is empty', async () => {
    mockOne(MOCK_COLLECTION, { ...ITEMS, count: 0, results: [] })
    renderAt('/collections/col-1')

    expect(await screen.findByText(/No items in this collection yet/)).toBeInTheDocument()
  })

  it("says when the collection doesn't exist", async () => {
    mockOne(new ApiError('Not found', { status: 404, detail: 'Not found.' }))
    renderAt('/collections/col-1')

    expect(await screen.findByRole('heading', { name: 'Collection not found' })).toBeInTheDocument()
  })

  it('renames the collection from Edit', async () => {
    mockOne()
    // Like the server: once saved, later reads give the new name too.
    const renamed = { ...MOCK_COLLECTION, name: 'React Hooks' }
    vi.mocked(apiPatch).mockImplementation(() => {
      mockOne(renamed)
      return Promise.resolve(renamed)
    })
    renderAt('/collections/col-1')

    fireEvent.click(await screen.findByRole('button', { name: 'Edit' }))
    const dialog = await screen.findByRole('dialog', { name: 'Edit Collection' })
    expect(within(dialog).getByLabelText('Name')).toHaveValue('React Patterns')
    fireEvent.change(within(dialog).getByLabelText('Name'), { target: { value: 'React Hooks' } })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save' }))

    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Collection updated'))
    expect(apiPatch).toHaveBeenCalledWith('/api/collections/col-1/', {
      name: 'React Hooks',
      description: 'Hooks and components',
    })
    expect(await screen.findByRole('heading', { name: 'React Hooks' })).toBeInTheDocument()
  })

  it('shows field errors from Edit', async () => {
    mockOne()
    vi.mocked(apiPatch).mockRejectedValue(
      new ApiError('Invalid', { status: 400, fieldErrors: { name: ['This field may not be blank.'] } }),
    )
    renderAt('/collections/col-1')

    fireEvent.click(await screen.findByRole('button', { name: 'Edit' }))
    const dialog = await screen.findByRole('dialog', { name: 'Edit Collection' })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save' }))

    expect(await within(dialog).findByText('This field may not be blank.')).toBeInTheDocument()
  })

  it('unfavorites the collection from its star', async () => {
    mockOne()
    // Like the server: once toggled, later reads give the new value too.
    vi.mocked(apiPost).mockImplementation(() => {
      mockOne({ ...MOCK_COLLECTION, is_favorite: false })
      return Promise.resolve({ is_favorite: false })
    })
    renderAt('/collections/col-1')
    const star = await screen.findByRole('button', { name: 'Favorite' })
    expect(star).toHaveAttribute('title', 'Remove from favorites')

    fireEvent.click(star)

    await waitFor(() => expect(star).toHaveAttribute('aria-pressed', 'false'))
    expect(apiPost).toHaveBeenCalledWith('/api/collections/col-1/toggle-favorite/')
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Removed from favorites'))
    expect(star).toHaveAttribute('title', 'Add to favorites')
  })

  it('deletes the collection and goes back to /collections', async () => {
    mockOne()
    vi.mocked(apiDelete).mockResolvedValue(undefined)
    const router = renderAt('/collections/col-1')

    fireEvent.click(await screen.findByRole('button', { name: 'Delete' }))
    const dialog = await screen.findByRole('alertdialog', { name: 'Delete collection?' })
    expect(dialog).toHaveTextContent('React Patterns will be deleted. Its items stay in your stash.')
    fireEvent.click(within(dialog).getByRole('button', { name: 'Delete' }))

    await waitFor(() => expect(router.state.location.pathname).toBe('/collections'))
    expect(apiDelete).toHaveBeenCalledWith('/api/collections/col-1/')
    expect(toast.success).toHaveBeenCalledWith('Collection deleted')
  })
})
