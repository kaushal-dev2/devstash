import { fireEvent, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { ItemFormFields, type ItemFormValues } from '@/components/items/ItemFormFields'
import { chooseOption, renderWithQueryClient } from '@/test/utils'

const VALUES: ItemFormValues = {
  description: 'About it',
  content: 'echo hi',
  url: 'https://example.com',
  language: 'bash',
  tags: 'cli',
  collection_ids: [],
}

function renderFields(type: string, errors = {}, onChange = vi.fn()) {
  renderWithQueryClient(<ItemFormFields type={type} values={VALUES} onChange={onChange} errors={errors} disabled={false} />)
  return onChange
}

describe('ItemFormFields', () => {
  it('shows content and language for a command', () => {
    renderFields('command')

    expect(screen.getByLabelText('Content')).toHaveValue('echo hi')
    expect(screen.getByLabelText('Language')).toHaveTextContent('Bash / Shell')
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

  it('saves Plain Text as an empty language', async () => {
    const onChange = renderFields('snippet')

    await chooseOption('Language', 'Plain Text')

    expect(onChange).toHaveBeenCalledWith('language', '')
  })

  it('keeps a language that is not in the list', () => {
    renderWithQueryClient(
      <ItemFormFields
        type="snippet"
        values={{ ...VALUES, language: 'elixir' }}
        onChange={vi.fn()}
        errors={{}}
        disabled={false}
      />,
    )

    expect(screen.getByLabelText('Language')).toHaveTextContent('elixir')
  })

  it('shows a snippet in the code editor with its language', async () => {
    renderFields('snippet')

    expect(await screen.findByTestId('monaco')).toHaveAttribute('data-language', 'shell')
    expect(screen.getByLabelText('Content')).toHaveValue('echo hi')
  })

  it('reports code typed in the editor', async () => {
    const onChange = renderFields('command')

    fireEvent.change(await screen.findByTestId('monaco'), { target: { value: 'ls -la' } })

    expect(onChange).toHaveBeenCalledWith('content', 'ls -la')
  })

  it('writes a note in the Markdown editor', () => {
    const onChange = renderFields('note')

    expect(screen.getByRole('tab', { name: 'Write' })).toHaveAttribute('aria-selected', 'true')
    fireEvent.change(screen.getByLabelText('Content'), { target: { value: '# Hi' } })

    expect(onChange).toHaveBeenCalledWith('content', '# Hi')
    expect(screen.queryByTestId('monaco')).not.toBeInTheDocument()
  })
})

