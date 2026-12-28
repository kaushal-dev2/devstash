import { useEffect, useRef } from 'react'

/** A new page of a list starts at the top; the first visit keeps its position.
 * The layout's <main> scrolls, not the window (DashboardLayout), so that moves. */
export function useScrollTopOnPageChange(page: number): void {
  const shownPage = useRef(page)
  useEffect(() => {
    if (shownPage.current !== page) document.querySelector('main')?.scrollTo({ top: 0 })
    shownPage.current = page
  }, [page])
}
