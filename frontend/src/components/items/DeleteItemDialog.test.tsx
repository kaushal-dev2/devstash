import { act, fireEvent, screen } from '@testing-library/react'
import { toast } from 'sonner'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { ApiError, apiDelete } from '@/api/client'
import { DeleteItemDialog } from '@/components/items/DeleteItemDialog'
import { renderWithQueryClient } from '@/test/utils'
import type { ItemDetail } from '@/types/item'

vi.mock('@/api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/api/client')>()),
  apiDelete: vi.fn(),
}))

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

const ITEM = { id: 'item-1', title: 'Tailwind docs' } as ItemDetail

function renderDialog() {
  const onOpenChange = vi.fn()
  const onDeleted = vi.fn()
  renderWithQueryClient(
    <DeleteItemDialog item={ITEM} open onOpenChange={onOpenChange} onDeleted={onDeleted} />,
  )
  return { onOpenChange, onDeleted }
}

async function confirm() {
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }))
  })
}

afterEach(() => {
  vi.mocked(apiDelete).mockReset()
  vi.mocked(toast.success).mockReset()
  vi.mocked(toast.error).mockReset()
})

describe('DeleteItemDialog', () => {
  it('names the item and says it is permanent', () => {
    renderDialog()

    expect(screen.getByRole('alertdialog', { name: 'Delete item?' })).toHaveTextContent(
      "Tailwind docs will be deleted for good. This can't be undone.",
    )
  })

  it('deletes, toasts, closes and reports it', async () => {
    vi.mocked(apiDelete).mockResolvedValue(undefined)
    const { onOpenChange, onDeleted } = renderDialog()

    await confirm()

    expect(apiDelete).toHaveBeenCalledWith('/api/items/item-1/')
    expect(toast.success).toHaveBeenCalledWith('Item deleted')
    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(onDeleted).toHaveBeenCalled()
  })

  it('cancels without deleting', () => {
    const { onOpenChange, onDeleted } = renderDialog()

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(apiDelete).not.toHaveBeenCalled()
    expect(onDeleted).not.toHaveBeenCalled()
  })

  it('shows an error toast and stays open when the delete fails', async () => {
    vi.mocked(apiDelete).mockRejectedValue(new ApiError('Not found', { status: 404, detail: 'Not found.' }))
    const { onDeleted } = renderDialog()

    await confirm()

    expect(toast.error).toHaveBeenCalledWith('Not found.')
    expect(onDeleted).not.toHaveBeenCalled()
    expect(screen.getByRole('alertdialog')).toBeInTheDocument()
  })
})
