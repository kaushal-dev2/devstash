import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { ItemCard } from '@/components/dashboard/ItemCard'
import { ItemDrawerContext } from '@/hooks/useItemDrawer'
import type { ItemSummary } from '@/types/item'

// An item updated just now; each test changes only what it checks.
function makeItem(overrides: Partial<ItemSummary> = {}): ItemSummary {
  return {
    id: 'item-1',
    title: 'useAuth Hook',
    description: 'Custom authentication hook',
    content: 'const useAuth = () => {}',
    url: '',
    is_favorite: false,
    is_pinned: false,
    item_type: { name: 'snippet', icon: 'Code', color: '#3b82f6' },
    tags: ['react', 'auth'],
    updated_at: new Date().toISOString(),
    file_name: '',
    file_size: null,
    expires_at: null,
    ...overrides,
  }
}

// jsdom has no clipboard; each test gets its own stand-in.
let writeText: ReturnType<typeof vi.fn>

beforeEach(() => {
  writeText = vi.fn().mockResolvedValue(undefined)
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
})

afterEach(() => {
  Reflect.deleteProperty(navigator, 'clipboard')
  vi.useRealTimers()
})

// Click Copy and let the clipboard promise settle.
async function clickCopy(): Promise<void> {
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Copy' }))
  })
}

describe('ItemCard details', () => {
  it('shows the title, description, date, and pinned and favorite marks', () => {
    render(<ItemCard item={makeItem({ is_pinned: true, is_favorite: true })} />)

    expect(screen.getByRole('heading', { name: 'useAuth Hook' })).toBeInTheDocument()
    expect(screen.getByText('Custom authentication hook')).toBeInTheDocument()
    expect(screen.getByText('Today')).toBeInTheDocument()
    expect(screen.getByText('Pinned')).toBeInTheDocument()
    expect(screen.getByText('Favorite')).toBeInTheDocument()
  })

  it('shows at most 3 tags', () => {
    render(<ItemCard item={makeItem({ tags: ['react', 'auth', 'hooks', 'extra'] })} />)

    const tags = screen.getByRole('list', { name: 'Tags' })
    expect(tags.children).toHaveLength(3)
    expect(screen.queryByText('extra')).not.toBeInTheDocument()
  })
})

describe('ItemCard copy button', () => {
  it('copies the content and says "Copied"', async () => {
    render(<ItemCard item={makeItem()} />)

    await clickCopy()

    expect(writeText).toHaveBeenCalledWith('const useAuth = () => {}')
    expect(screen.getByRole('button', { name: 'Copied' })).toBeInTheDocument()
  })

  it('copies the URL of a link', async () => {
    const link = makeItem({
      content: '',
      url: 'https://tailwindcss.com/docs',
      item_type: { name: 'link', icon: 'Link', color: '#10b981' },
    })
    render(<ItemCard item={link} />)

    await clickCopy()

    expect(writeText).toHaveBeenCalledWith('https://tailwindcss.com/docs')
  })

  it('goes back to "Copy" after 2 seconds', async () => {
    vi.useFakeTimers()
    render(<ItemCard item={makeItem()} />)

    await clickCopy()
    act(() => {
      vi.advanceTimersByTime(2000)
    })

    expect(screen.getByRole('button', { name: 'Copy' })).toBeInTheDocument()
  })

  it('has no copy button when there is nothing to copy', () => {
    render(<ItemCard item={makeItem({ content: '', url: '' })} />)

    expect(screen.queryByRole('button', { name: 'Copy' })).not.toBeInTheDocument()
  })
})

describe('ItemCard opening', () => {
  const openItem = vi.fn()

  function renderWithDrawer(item: ItemSummary) {
    render(
      <ItemDrawerContext.Provider value={{ openItemId: null, openItem, closeItem: vi.fn() }}>
        <ItemCard item={item} />
      </ItemDrawerContext.Provider>,
    )
  }

  afterEach(() => {
    openItem.mockReset()
  })

  it('opens the drawer with the item when the card is clicked', () => {
    renderWithDrawer(makeItem())

    fireEvent.click(screen.getByRole('button', { name: 'Open useAuth Hook' }))

    expect(openItem).toHaveBeenCalledWith('item-1')
  })

  it('is a real button, so Enter and Space open it from the keyboard', () => {
    renderWithDrawer(makeItem())

    const open = screen.getByRole('button', { name: 'Open useAuth Hook' })
    expect(open.tagName).toBe('BUTTON')
    expect(open).toHaveAttribute('type', 'button')
  })

  it('copies without opening the drawer', async () => {
    renderWithDrawer(makeItem())

    await clickCopy()

    expect(writeText).toHaveBeenCalled()
    expect(openItem).not.toHaveBeenCalled()
  })
})

