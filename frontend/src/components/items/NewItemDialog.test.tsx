import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { toast } from 'sonner'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { ApiError, apiGet, apiPost } from '@/api/client'
import { NewItemDialog } from '@/components/items/NewItemDialog'
import { MOCK_ITEM_TYPES } from '@/lib/mockData'
import { chooseOption, renderWithQueryClient } from '@/test/utils'

vi.mock('@/api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/api/client')>()),
  apiGet: vi.fn(),
  apiPost: vi.fn(),
}))

vi.mock('sonner', () => ({ toast: { success: vi.fn() } }))

function renderDialog(defaultType = 'snippet') {
  const onClose = vi.fn()
  renderWithQueryClient(<NewItemDialog open defaultType={defaultType} onClose={onClose} />)
  return { onClose, dialog: screen.getByRole('dialog') }
}

function type(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } })
}

async function submit() {
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Create' }))
  })
}

const COLLECTION_OPTIONS = [
  { id: 'col-1', name: 'React Patterns' },
  { id: 'col-2', name: 'Python' },
]

beforeEach(() => {
  vi.mocked(apiGet).mockImplementation(((path: string) =>
    Promise.resolve(path === '/api/collections/options/' ? COLLECTION_OPTIONS : MOCK_ITEM_TYPES)) as typeof apiGet)
})

afterEach(() => {
  vi.mocked(apiGet).mockReset()
  vi.mocked(apiPost).mockReset()
  vi.mocked(toast.success).mockReset()
})

describe('NewItemDialog', () => {
  it('opens on the given type with its fields', () => {
    const { dialog } = renderDialog('snippet')

    expect(within(dialog).getByRole('heading', { name: 'New Snippet' })).toBeInTheDocument()
    expect(screen.getByLabelText('Title')).toBeInTheDocument()
    expect(screen.getByLabelText('Content')).toBeInTheDocument()
    expect(screen.getByLabelText('Language')).toBeInTheDocument()
    expect(screen.queryByLabelText('URL')).not.toBeInTheDocument()
  })

  it('shows a URL and no content for a link', () => {
    renderDialog('link')

    expect(screen.getByLabelText('URL')).toBeInTheDocument()
    expect(screen.queryByLabelText('Content')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Language')).not.toBeInTheDocument()
  })

  it('shows content without a language for a note', () => {
    renderDialog('note')

    expect(screen.getByLabelText('Content')).toBeInTheDocument()
    expect(screen.queryByLabelText('Language')).not.toBeInTheDocument()
  })

  it('creates the item, toasts and closes', async () => {
    vi.mocked(apiPost).mockResolvedValue({ id: 'new' })
    const { onClose } = renderDialog('snippet')
    type('Title', 'useAuth Hook')
    type('Description', 'Auth hook')
    type('Content', 'export function useAuth() {}')
    await chooseOption('Language', 'TypeScript')
    type('Tags', 'React, hooks,')

    await submit()

    expect(apiPost).toHaveBeenCalledWith('/api/items/', {
      type: 'snippet',
      title: 'useAuth Hook',
      description: 'Auth hook',
      content: 'export function useAuth() {}',
      url: '',
      language: 'typescript',
      tags: ['React', 'hooks'],
      collection_ids: [],
    })
    await waitFor(() => expect(onClose).toHaveBeenCalled())
    expect(toast.success).toHaveBeenCalledWith('Item created')
  })

  it('puts the new item in the collections ticked in the picker', async () => {
    vi.mocked(apiPost).mockResolvedValue({})
    renderDialog('note')
    type('Title', 'Reading list')
    const picker = screen.getByLabelText('Collections')
    await waitFor(() => expect(picker).toBeEnabled())
    expect(picker).toHaveTextContent('None')

    fireEvent.keyDown(picker, { key: 'Enter' })
    fireEvent.click(await screen.findByRole('menuitemcheckbox', { name: 'Python' }))
    fireEvent.click(screen.getByRole('menuitemcheckbox', { name: 'React Patterns' }))
    fireEvent.keyDown(screen.getByRole('menu'), { key: 'Escape' })
    expect(picker).toHaveTextContent('React Patterns, Python')
    await submit()

    expect(apiPost).toHaveBeenCalledWith(
      '/api/items/',
      expect.objectContaining({ collection_ids: ['col-2', 'col-1'] }),
    )
  })

  it("shows the server's field errors under their fields", async () => {
    vi.mocked(apiPost).mockRejectedValue(
      new ApiError('Invalid', {
        status: 400,
        fieldErrors: { title: ['This field may not be blank.'], url: ['Enter a valid URL.'] },
      }),
    )
    const { onClose } = renderDialog('link')

    await submit()

    expect(await screen.findByText('This field may not be blank.')).toBeInTheDocument()
    expect(screen.getByText('Enter a valid URL.')).toBeInTheDocument()
    expect(screen.getByLabelText('Title')).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByLabelText('URL')).toHaveAttribute('aria-describedby', 'item-url-error')
    expect(onClose).not.toHaveBeenCalled()
    expect(toast.success).not.toHaveBeenCalled()
  })

  it('shows an error that belongs to no field', async () => {
    vi.mocked(apiPost).mockRejectedValue(new ApiError('Network', { status: 0, code: 'network_error' }))
    renderDialog()

    await submit()

    expect(await screen.findByRole('alert')).toHaveTextContent("Can't reach the server. Try again.")
  })

  it('shows "Creating…" and blocks a second click while saving', async () => {
    vi.mocked(apiPost).mockReturnValue(new Promise(() => {}))
    renderDialog()

    await submit()

    expect(await screen.findByRole('button', { name: 'Creating…' })).toBeDisabled()
  })

  it('closes on Cancel without saving', () => {
    const { onClose } = renderDialog()

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(onClose).toHaveBeenCalled()
    expect(apiPost).not.toHaveBeenCalled()
  })
})
