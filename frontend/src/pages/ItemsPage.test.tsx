import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { ApiError, apiGet } from '@/api/client'
import { MOCK_DASHBOARD } from '@/lib/mockData'
import { routes } from '@/router'
import { mockApiGetByPath } from '@/test/apiMocks'
import { renderWithQueryClient } from '@/test/utils'
import type { ItemSummary, PaginatedItems } from '@/types/item'

vi.mock('@/api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/api/client')>()),
  apiGet: vi.fn(),
}))

const ITEMS = MOCK_DASHBOARD.recent_items.slice(0, 2)

function page(overrides: Partial<PaginatedItems> = {}): PaginatedItems {
  return { count: ITEMS.length, total_pages: 1, next: null, previous: null, results: ITEMS, ...overrides }
}

/** The app's mocks, plus `items` (a page or an error) for every /api/items/ URL. */
function mockItems(items: PaginatedItems | ApiError | Promise<never>): void {
  mockApiGetByPath()
  const fallback = vi.mocked(apiGet).getMockImplementation()!
  vi.mocked(apiGet).mockImplementation(((path: string) => {
    if (!path.startsWith('/api/items/')) return fallback(path)
    if (items instanceof Promise) return items
    return items instanceof ApiError ? Promise.reject(items) : Promise.resolve(items)
  }) as typeof apiGet)
}

function renderAt(path: string) {
  renderWithQueryClient(<RouterProvider router={createMemoryRouter(routes, { initialEntries: [path] })} />)
}

async function main(): Promise<HTMLElement> {
  return screen.findByRole('main')
}

// jsdom has no Element.scrollTo. The layout's <main> scrolls, not the window.
const scrollTo = vi.fn()

beforeEach(() => {
  scrollTo.mockReset()
  Element.prototype.scrollTo = scrollTo
})

afterEach(() => {
  vi.mocked(apiGet).mockReset()
})

describe('ItemsPage', () => {
  it('shows the type, its count and its items', async () => {
    mockItems(page())
    renderAt('/items/snippets')

    const content = await main()
    expect(await within(content).findByRole('heading', { name: 'Snippets' })).toBeInTheDocument()
    expect(await within(content).findByText('2 items')).toBeInTheDocument()
    expect(within(content).getByText(ITEMS[0].title)).toBeInTheDocument()
    expect(within(content).getByText(ITEMS[1].title)).toBeInTheDocument()
    expect(vi.mocked(apiGet)).toHaveBeenCalledWith('/api/items/?type=snippet')
    expect(screen.queryByRole('navigation', { name: 'Pagination' })).not.toBeInTheDocument()
    expect(scrollTo).not.toHaveBeenCalled()
  })

  it('says "1 item" for one item', async () => {
    mockItems(page({ count: 1, results: ITEMS.slice(0, 1) }))
    renderAt('/items/snippets')

    expect(await within(await main()).findByText('1 item')).toBeInTheDocument()
  })

  it('shows loading while the page loads', async () => {
    mockItems(new Promise<never>(() => {}))
    renderAt('/items/notes')

    expect(await within(await main()).findByText('Loading notes…')).toBeInTheDocument()
  })

  it('says when a type has no items', async () => {
    mockItems(page({ count: 0, results: [] }))
    renderAt('/items/links')

    expect(await within(await main()).findByText('No links yet.')).toBeInTheDocument()
  })

  it('reads the page from the URL and shows the page links', async () => {
    mockItems(page({ count: 30, total_pages: 2 }))
    renderAt('/items/snippets?page=2')

    expect(await screen.findByRole('link', { name: 'Page 2' })).toHaveAttribute('aria-current', 'page')
    expect(vi.mocked(apiGet)).toHaveBeenCalledWith('/api/items/?type=snippet&page=2')
  })

  it('scrolls the main area to the top on a page change', async () => {
    mockItems(page({ count: 30, total_pages: 2 }))
    renderAt('/items/snippets')

    fireEvent.click(await screen.findByRole('link', { name: 'Page 2' }))

    await waitFor(() => expect(scrollTo).toHaveBeenCalledWith({ top: 0 }))
    expect(scrollTo.mock.contexts[0]).toBe(screen.getByRole('main'))
  })

  it('treats a bad page number as page 1', async () => {
    mockItems(page())
    renderAt('/items/snippets?page=abc')

    await within(await main()).findByText('2 items')
    expect(vi.mocked(apiGet)).toHaveBeenCalledWith('/api/items/?type=snippet')
  })

  it('links back to page 1 from a page past the last', async () => {
    mockItems(new ApiError('Invalid page.', { status: 404 }))
    renderAt('/items/snippets?page=9')

    const alert = await within(await main()).findByRole('alert')
    expect(alert).toHaveTextContent("This page doesn't exist.")
    expect(within(alert).getByRole('link', { name: 'Go to page 1' })).toHaveAttribute(
      'href',
      '/items/snippets',
    )
  })

  it('shows an error when the items fail to load', async () => {
    mockItems(new ApiError('Server error', { status: 500 }))
    renderAt('/items/snippets')

    expect(await within(await main()).findByRole('alert')).toHaveTextContent(
      "Couldn't load your items. Try again later.",
    )
  })

  it('shows "Page not found" for an unknown type', async () => {
    mockItems(page())
    renderAt('/items/widgets')

    expect(
      await within(await main()).findByRole('heading', { name: 'Page not found' }),
    ).toBeInTheDocument()
    expect(vi.mocked(apiGet)).not.toHaveBeenCalledWith(expect.stringContaining('/api/items/'))
  })
})

describe('ItemsPage for uploads', () => {
  const UPLOAD: ItemSummary = {
    ...ITEMS[0],
    id: 'up-1',
    title: 'Login page',
    content: '',
    file_name: 'login.png',
    file_size: 2048,
    expires_at: new Date(Date.now() + 42.5 * 60_000).toISOString(),
  }

  it('shows images as a gallery, with the notice and the time left', async () => {
    mockItems(page({ count: 1, results: [UPLOAD] }))
    renderAt('/items/images')

    const content = await main()
    expect(await within(content).findByRole('button', { name: 'Open Login page' })).toBeInTheDocument()
    expect(content.querySelector('img')).toHaveAttribute('src', '/api/items/up-1/download/')
    expect(within(content).getByText('Deletes in 42 min')).toBeInTheDocument()
    expect(within(content).getByText('Experimental.')).toBeInTheDocument()
  })

  it('shows files as rows with a download link', async () => {
    mockItems(page({ count: 1, results: [{ ...UPLOAD, file_name: 'notes.pdf' }] }))
    renderAt('/items/files')

    const row = await within(await main()).findByRole('listitem')
    expect(within(row).getByText('notes.pdf')).toBeInTheDocument()
    expect(within(row).getByText('2 KB')).toBeInTheDocument()
    expect(within(row).getByRole('link', { name: 'Download notes.pdf' })).toHaveAttribute(
      'href',
      '/api/items/up-1/download/',
    )
    expect(screen.getByText('Experimental.')).toBeInTheDocument()
  })

  it('has no notice or badge for other types', async () => {
    mockItems(page())
    renderAt('/items/snippets')

    await within(await main()).findByText('2 items')
    expect(screen.queryByText('Experimental.')).not.toBeInTheDocument()
    expect(screen.queryByText(/Deletes in/)).not.toBeInTheDocument()
  })
})
