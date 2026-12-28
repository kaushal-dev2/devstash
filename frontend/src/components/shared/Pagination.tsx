// Adapted from DevStash by Brad Traversy, MIT License.
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Link } from 'react-router'

import { pageEntries } from '@/lib/pagination'
import { cn } from '@/lib/utils'

interface PaginationProps {
  currentPage: number
  totalPages: number
  /** The page's path without `?page=`, e.g. /items/snippets. */
  basePath: string
}

function pageUrl(basePath: string, page: number): string {
  return page === 1 ? basePath : `${basePath}?page=${page}`
}

const LINK_CLASS =
  'flex h-9 min-w-9 items-center justify-center gap-1 rounded-md border border-border bg-background px-3 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground'

export function Pagination({ currentPage, totalPages, basePath }: PaginationProps) {
  if (totalPages <= 1) return null

  return (
    <nav className="flex items-center justify-center gap-1" aria-label="Pagination">
      {currentPage > 1 && (
        <Link to={pageUrl(basePath, currentPage - 1)} className={LINK_CLASS}>
          <ChevronLeft className="size-4" aria-hidden="true" />
          Previous
        </Link>
      )}
      {pageEntries(currentPage, totalPages).map((entry, index) =>
        entry === 'ellipsis' ? (
          <span key={`ellipsis-${index}`} className="px-2 text-muted-foreground" aria-hidden="true">
            …
          </span>
        ) : (
          <Link
            key={entry}
            to={pageUrl(basePath, entry)}
            aria-current={entry === currentPage ? 'page' : undefined}
            aria-label={`Page ${entry}`}
            className={cn(
              LINK_CLASS,
              entry === currentPage &&
                'border-primary bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground',
            )}
          >
            {entry}
          </Link>
        ),
      )}
      {currentPage < totalPages && (
        <Link to={pageUrl(basePath, currentPage + 1)} className={LINK_CLASS}>
          Next
          <ChevronRight className="size-4" aria-hidden="true" />
        </Link>
      )}
    </nav>
  )
}
