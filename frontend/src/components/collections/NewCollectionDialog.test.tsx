import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { toast } from 'sonner'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { ApiError, apiPost } from '@/api/client'
import { NewCollectionDialog } from '@/components/collections/NewCollectionDialog'
import { MOCK_COLLECTION } from '@/test/collectionMocks'
import { renderWithQueryClient } from '@/test/utils'

vi.mock('@/api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/api/client')>()),
  apiPost: vi.fn(),
}))

vi.mock('sonner', () => ({ toast: { success: vi.fn() } }))

function renderDialog() {
  const onClose = vi.fn()
  renderWithQueryClient(
    <MemoryRouter initialEntries={['/dashboard']}>
      <Routes>
        <Route path="/dashboard" element={<NewCollectionDialog open onClose={onClose} />} />
        <Route path="/collections/:id" element={<p>Collection page</p>} />
        <Route path="/upgrade" element={<p>Upgrade page</p>} />
      </Routes>
    </MemoryRouter>,
  )
  return { onClose, dialog: screen.getByRole('dialog', { name: 'New Collection' }) }
}

afterEach(() => {
  vi.mocked(apiPost).mockReset()
})

describe('NewCollectionDialog', () => {
  it('creates the collection, toasts, closes and opens its page', async () => {
    vi.mocked(apiPost).mockResolvedValue(MOCK_COLLECTION)
    const { onClose, dialog } = renderDialog()
    fireEvent.change(within(dialog).getByLabelText('Name'), { target: { value: 'React Patterns' } })
    fireEvent.change(within(dialog).getByLabelText('Description'), { target: { value: 'Hooks' } })

    await act(async () => {
      fireEvent.click(within(dialog).getByRole('button', { name: 'Create' }))
    })

    expect(apiPost).toHaveBeenCalledWith('/api/collections/', { name: 'React Patterns', description: 'Hooks' })
    await waitFor(() => expect(onClose).toHaveBeenCalled())
    expect(toast.success).toHaveBeenCalledWith('Collection created')
    expect(await screen.findByText('Collection page')).toBeInTheDocument()
  })

  it('shows a field error and stays open', async () => {
    vi.mocked(apiPost).mockRejectedValue(
      new ApiError('Invalid', { status: 400, fieldErrors: { name: ['This field may not be blank.'] } }),
    )
    const { onClose, dialog } = renderDialog()

    await act(async () => {
      fireEvent.click(within(dialog).getByRole('button', { name: 'Create' }))
    })

    expect(await within(dialog).findByText('This field may not be blank.')).toBeInTheDocument()
    expect(within(dialog).getByLabelText('Name')).toHaveAttribute('aria-invalid', 'true')
    expect(onClose).not.toHaveBeenCalled()
  })

  it('at the limit, keeps the form and links to the upgrade page', async () => {
    vi.mocked(apiPost).mockRejectedValue(
      new ApiError('x', { status: 403, code: 'limit_reached', detail: 'Limit of 3 collections.' }),
    )
    const { onClose, dialog } = renderDialog()
    fireEvent.change(within(dialog).getByLabelText('Name'), { target: { value: 'Fourth' } })

    await act(async () => {
      fireEvent.click(within(dialog).getByRole('button', { name: 'Create' }))
    })

    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Limit of 3 collections.')
    expect(within(dialog).getByLabelText('Name')).toHaveValue('Fourth')
    expect(onClose).not.toHaveBeenCalled()

    fireEvent.click(within(dialog).getByRole('link', { name: 'Upgrade to Pro' }))

    expect(onClose).toHaveBeenCalledOnce()
    expect(await screen.findByText('Upgrade page')).toBeInTheDocument()
  })

  it('cancels', () => {
    const { onClose, dialog } = renderDialog()

    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }))

    expect(onClose).toHaveBeenCalled()
    expect(apiPost).not.toHaveBeenCalled()
  })
})
