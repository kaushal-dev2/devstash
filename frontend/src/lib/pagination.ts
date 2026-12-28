// Adapted from DevStash by Brad Traversy, MIT License.
const MAX_PAGE_LINKS = 5

export type PageEntry = number | 'ellipsis'

/** Up to 5 page numbers: the first, the last, the pages around the current
 * one, and an ellipsis for each gap. */
export function pageEntries(currentPage: number, totalPages: number): PageEntry[] {
  if (totalPages <= MAX_PAGE_LINKS) {
    return Array.from({ length: totalPages }, (_, index) => index + 1)
  }
  const entries: PageEntry[] = [1]
  if (currentPage > 3) entries.push('ellipsis')
  const start = Math.max(2, currentPage - 1)
  const end = Math.min(totalPages - 1, currentPage + 1)
  for (let page = start; page <= end; page++) entries.push(page)
  if (currentPage < totalPages - 2) entries.push('ellipsis')
  entries.push(totalPages)
  return entries
}

/** `?page=` as a whole number from 1; anything else counts as page 1. */
export function pageFromQuery(value: string | null): number {
  const page = Number(value)
  return Number.isInteger(page) && page >= 1 ? page : 1
}

