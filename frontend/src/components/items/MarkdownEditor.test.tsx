import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { MarkdownEditor } from '@/components/items/MarkdownEditor'

describe('MarkdownEditor', () => {
  it('starts on Write and reports typing', () => {
    const onChange = vi.fn()
    render(<MarkdownEditor value="" onChange={onChange} />)

    fireEvent.change(screen.getByLabelText('Content'), { target: { value: '**bold**' } })

    expect(onChange).toHaveBeenCalledWith('**bold**')
    expect(screen.getByText('Markdown')).toBeInTheDocument()
  })

  it('shows the text formatted on Preview, and back on Write', async () => {
    render(<MarkdownEditor value="# Title" onChange={vi.fn()} />)

    fireEvent.click(screen.getByRole('tab', { name: 'Preview' }))

    // The first lazy load of react-markdown in a test run can take over a second.
    expect(
      await screen.findByRole('heading', { name: 'Title' }, { timeout: 5000 }),
    ).toBeInTheDocument()
    expect(screen.queryByLabelText('Content')).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('tab', { name: 'Write' }))

    expect(screen.getByLabelText('Content')).toHaveValue('# Title')
  })

  it('says when there is nothing to preview', () => {
    render(<MarkdownEditor value="  " onChange={vi.fn()} />)

    fireEvent.click(screen.getByRole('tab', { name: 'Preview' }))

    expect(screen.getByText('Nothing to preview')).toBeInTheDocument()
  })
})
