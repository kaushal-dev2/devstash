import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { ItemFormFields, type ItemFormValues } from '@/components/items/ItemFormFields'

const VALUES: ItemFormValues = {
  description: 'About it',
  content: 'echo hi',
  url: 'https://example.com',
  language: 'bash',
  tags: 'cli',
}

function renderFields(type: string, errors = {}, onChange = vi.fn()) {
  render(<ItemFormFields type={type} values={VALUES} onChange={onChange} errors={errors} disabled={false} />)
  return onChange
}

describe('ItemFormFields', () => {
  it('shows content and language for a command', () => {
    renderFields('command')

    expect(screen.getByLabelText('Content')).toHaveValue('echo hi')
    expect(screen.getByLabelText('Language')).toHaveValue('bash')
    expect(screen.queryByLabelText('URL')).not.toBeInTheDocument()
  })

  it('shows content without language for a prompt', () => {
    renderFields('prompt')

    expect(screen.getByLabelText('Content')).toBeInTheDocument()
    expect(screen.queryByLabelText('Language')).not.toBeInTheDocument()
  })

  it('shows the URL instead of content for a link', () => {
    renderFields('link')

    expect(screen.getByLabelText('URL')).toHaveValue('https://example.com')
    expect(screen.queryByLabelText('Content')).not.toBeInTheDocument()
    expect(screen.getByLabelText('Tags')).toHaveValue('cli')
  })

  it('reports which field changed', () => {
    const onChange = renderFields('note')

    fireEvent.change(screen.getByLabelText('Tags'), { target: { value: 'a, b' } })

    expect(onChange).toHaveBeenCalledWith('tags', 'a, b')
  })

  it('shows a field error under its field', () => {
    renderFields('link', { url: ['Enter a URL.'] })

    expect(screen.getByLabelText('URL')).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByLabelText('URL')).toHaveAccessibleDescription('Enter a URL.')
  })
})
