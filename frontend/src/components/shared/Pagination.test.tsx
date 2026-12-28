import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'

import { Pagination } from '@/components/shared/Pagination'

function renderPagination(currentPage: number, totalPages: number) {
  return render(
    <MemoryRouter>
      <Pagination currentPage={currentPage} totalPages={totalPages} basePath="/items/snippets" />
    </MemoryRouter>,
  )
}

describe('Pagination', () => {
  it('shows nothing for a single page', () => {
    renderPagination(1, 1)

    expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
  })

  it('links each page, page 1 without ?page=', () => {
    renderPagination(2, 3)

    expect(screen.getByRole('link', { name: 'Page 1' })).toHaveAttribute('href', '/items/snippets')
    expect(screen.getByRole('link', { name: 'Page 3' })).toHaveAttribute(
      'href',
      '/items/snippets?page=3',
    )
    expect(screen.getByRole('link', { name: 'Page 2' })).toHaveAttribute('aria-current', 'page')
  })

  it('shows Previous and Next only when there is a page to go to', () => {
    renderPagination(1, 3)

    expect(screen.queryByRole('link', { name: /Previous/ })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Next/ })).toHaveAttribute(
      'href',
      '/items/snippets?page=2',
    )
  })

  it('shows Previous on the last page', () => {
    renderPagination(3, 3)

    expect(screen.getByRole('link', { name: /Previous/ })).toHaveAttribute(
      'href',
      '/items/snippets?page=2',
    )
    expect(screen.queryByRole('link', { name: /Next/ })).not.toBeInTheDocument()
  })
})
