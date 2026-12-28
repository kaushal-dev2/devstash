import { fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { ApiError, apiGet } from '@/api/client'
import { CollectionPicker } from '@/components/items/CollectionPicker'
import { renderWithQueryClient } from '@/test/utils'

vi.mock('@/api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/api/client')>()),
  apiGet: vi.fn(),
}))

const OPTIONS = [
  { id: 'col-1', name: 'React Patterns' },
  { id: 'col-2', name: 'Python' },
]

function renderPicker(value: string[] = [], errors?: string[]) {
  const onChange = vi.fn()
  renderWithQueryClient(
    <>
      <label htmlFor="picker">Collections</label>
      <CollectionPicker id="picker" value={value} onChange={onChange} errors={errors} disabled={false} />
    </>,
  )
  return { onChange, button: screen.getByRole('button', { name: 'Collections' }) }
}

afterEach(() => {
  vi.mocked(apiGet).mockReset()
})

describe('CollectionPicker', () => {
  it('names the chosen collections and describes the button with them', async () => {
    vi.mocked(apiGet).mockResolvedValue(OPTIONS)
    const { button } = renderPicker(['col-2'])

    await waitFor(() => expect(button).toHaveTextContent('Python'))
    expect(button).toHaveAccessibleDescription('Python')
    expect(apiGet).toHaveBeenCalledWith('/api/collections/options/')
  })

  it('ticks and unticks a collection', async () => {
    vi.mocked(apiGet).mockResolvedValue(OPTIONS)
    const { onChange, button } = renderPicker(['col-1'])
    await waitFor(() => expect(button).toBeEnabled())

    fireEvent.keyDown(button, { key: 'Enter' })
    const react = await screen.findByRole('menuitemcheckbox', { name: 'React Patterns' })
    expect(react).toHaveAttribute('aria-checked', 'true')
    fireEvent.click(react)
    expect(onChange).toHaveBeenLastCalledWith([])
    fireEvent.click(screen.getByRole('menuitemcheckbox', { name: 'Python' }))
    expect(onChange).toHaveBeenLastCalledWith(['col-1', 'col-2'])
  })

  it('says when there are no collections yet', async () => {
    vi.mocked(apiGet).mockResolvedValue([])
    const { button } = renderPicker()
    await waitFor(() => expect(button).toBeEnabled())

    fireEvent.keyDown(button, { key: 'Enter' })

    expect(await screen.findByText('No collections yet.')).toBeInTheDocument()
    expect(button).toHaveTextContent('None')
  })

  it('marks the button invalid with the server error', async () => {
    vi.mocked(apiGet).mockRejectedValue(new ApiError('Boom', { status: 500 }))
    const { button } = renderPicker([], ['Choose only your own collections.'])

    expect(button).toHaveAttribute('aria-invalid', 'true')
    expect(button.getAttribute('aria-describedby')).toBe('picker-value picker-error')
  })
})
