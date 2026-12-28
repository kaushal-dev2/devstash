import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import MarkdownView from '@/components/items/MarkdownView'

describe('MarkdownView', () => {
  it('formats headings, lists, tables and task lists', () => {
    render(
      <MarkdownView
        content={'## Plan\n\n- one\n\n| a | b |\n| - | - |\n| 1 | 2 |\n\n- [x] done\n\n~~old~~'}
      />,
    )

    expect(screen.getByRole('heading', { level: 2, name: 'Plan' })).toBeInTheDocument()
    expect(screen.getByRole('table')).toHaveTextContent('12')
    expect(screen.getByRole('checkbox')).toBeChecked()
    expect(screen.getByText('old').tagName).toBe('DEL')
  })

  it('never renders raw HTML', () => {
    const { container } = render(
      <MarkdownView content={'<script>alert(1)</script>\n\n<img src=x onerror="alert(1)">'} />,
    )

    expect(container.querySelector('script')).toBeNull()
    expect(container.querySelector('img')).toBeNull()
  })

  it('opens links in a new tab, cut off from the app', () => {
    render(<MarkdownView content="[Docs](https://tailwindcss.com/docs)" />)

    const link = screen.getByRole('link', { name: 'Docs' })
    expect(link).toHaveAttribute('href', 'https://tailwindcss.com/docs')
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
  })

  it('drops javascript: links', () => {
    render(<MarkdownView content="[bad](javascript:alert(1))" />)

    expect(screen.getByText('bad').closest('a')).not.toHaveAttribute('href', 'javascript:alert(1)')
  })
})
