import { act, fireEvent, screen } from '@testing-library/react'
import { toast } from 'sonner'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { ApiError, apiPatch } from '@/api/client'
import { ItemEditForm } from '@/components/items/ItemEditForm'
import { Sheet, SheetContent } from '@/components/ui/sheet'
import { renderWithQueryClient } from '@/test/utils'
import type { ItemDetail } from '@/types/item'

vi.mock('@/api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/api/client')>()),
  apiPatch: vi.fn(),
}))

vi.mock('sonner', () => ({ toast: { success: vi.fn() } }))

const ITEM: ItemDetail = {
  id: 'item-1',
  title: 'useAuth Hook',
  description: 'Custom hook',
  content: 'export function useAuth() {}',
  url: '',
  is_favorite: false,
  is_pinned: false,
  item_type: { name: 'snippet', icon: 'Code', color: '#3b82f6' },
  tags: ['react', 'auth'],
  updated_at: '2026-01-20T10:00:00Z',
  content_type: 'TEXT',
  language: 'typescript',
  collections: [],
  created_at: '2026-01-15T10:00:00Z',
}

// The form uses SheetTitle, so it renders inside a Sheet as in the drawer.
function renderForm(item = ITEM) {
  const onDone = vi.fn()
  renderWithQueryClient(
    <Sheet open>
      <SheetContent>
        <ItemEditForm item={item} onDone={onDone} />
      </SheetContent>
    </Sheet>,
  )
  return onDone
}

async function save() {
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
  })
}

afterEach(() => {
  vi.mocked(apiPatch).mockReset()
  vi.mocked(toast.success).mockReset()
})

describe('ItemEditForm', () => {
  it("fills in the item's values", () => {
    renderForm()

    expect(screen.getByRole('heading', { name: 'Edit Snippet' })).toBeInTheDocument()
    expect(screen.getByLabelText('Title')).toHaveValue('useAuth Hook')
    expect(screen.getByLabelText('Content')).toHaveValue('export function useAuth() {}')
    expect(screen.getByLabelText('Language')).toHaveTextContent('TypeScript')
    expect(screen.getByLabelText('Tags')).toHaveValue('react, auth')
  })

  it('saves the changes, toasts and leaves edit mode', async () => {
    vi.mocked(apiPatch).mockResolvedValue({ ...ITEM, title: 'useSession' })
    const onDone = renderForm()
    fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'useSession' } })
    fireEvent.change(screen.getByLabelText('Tags'), { target: { value: 'React, , session ' } })

    await save()

    expect(apiPatch).toHaveBeenCalledWith('/api/items/item-1/', {
      title: 'useSession',
      description: 'Custom hook',
      content: 'export function useAuth() {}',
      url: '',
      language: 'typescript',
      tags: ['React', 'session'],
    })
    expect(toast.success).toHaveBeenCalledWith('Item updated')
    expect(onDone).toHaveBeenCalled()
  })

  it('cancels without saving', () => {
    const onDone = renderForm()

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(onDone).toHaveBeenCalled()
    expect(apiPatch).not.toHaveBeenCalled()
  })

  it('shows field errors and stays in edit mode', async () => {
    vi.mocked(apiPatch).mockRejectedValue(
      new ApiError('Invalid', {
        status: 400,
        fieldErrors: { title: ['This field may not be blank.'] },
      }),
    )
    const onDone = renderForm()

    await save()

    expect(await screen.findByText('This field may not be blank.')).toBeInTheDocument()
    expect(screen.getByLabelText('Title')).toHaveAttribute('aria-invalid', 'true')
    expect(onDone).not.toHaveBeenCalled()
  })

  it('shows a general error', async () => {
    vi.mocked(apiPatch).mockRejectedValue(new ApiError('Not found', { status: 404, detail: 'Not found.' }))
    renderForm()

    await save()

    expect(await screen.findByRole('alert')).toHaveTextContent('Not found.')
  })

  it('shows the URL field for a link', () => {
    renderForm({ ...ITEM, item_type: { name: 'link', icon: 'Link', color: '#10b981' }, content: '', url: 'https://x.dev' })

    expect(screen.getByLabelText('URL')).toHaveValue('https://x.dev')
    expect(screen.queryByLabelText('Content')).not.toBeInTheDocument()
  })
})
