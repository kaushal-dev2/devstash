import { useEffect, useRef } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'

import { ApiError } from '@/api/client'
import { ItemCard } from '@/components/dashboard/ItemCard'
import { ItemsPageHeader } from '@/components/items/ItemsPageHeader'
import { Pagination } from '@/components/shared/Pagination'
import { useItems } from '@/hooks/useItems'
import { useItemTypes } from '@/hooks/useItemTypes'
import { typeFromRoute } from '@/lib/itemTypes'
import type { ItemType } from '@/types/itemType'

/** `?page=` as a whole number from 1; anything else counts as page 1. */
function pageFromQuery(value: string | null): number {
  const page = Number(value)
  return Number.isInteger(page) && page >= 1 ? page : 1
}

/** /items/:type: one type's items, pinned first, 21 to a page. */
export function ItemsPage() {
  const { type: word = '' } = useParams()
  const itemTypes = useItemTypes()

  if (itemTypes.isPending) return <p className="text-muted-foreground">Loading…</p>
  if (itemTypes.isError) {
    return <p className="text-destructive">Couldn&apos;t load your items. Try again later.</p>
  }
  const itemType = typeFromRoute(word, itemTypes.data)
  if (!itemType) return <UnknownType />
  return <TypeItems itemType={itemType} basePath={`/items/${word}`} />
}

interface TypeItemsProps {
  itemType: ItemType
  basePath: string
}

function TypeItems({ itemType, basePath }: TypeItemsProps) {
  const [searchParams] = useSearchParams()
  const page = pageFromQuery(searchParams.get('page'))
  const items = useItems(itemType.name, page)
  const plural = `${itemType.name}s`

  // A new page starts at the top; the first visit keeps its position. The layout's
  // <main> scrolls, not the window (DashboardLayout), so that's what moves.
  const shownPage = useRef(page)
  useEffect(() => {
    if (shownPage.current !== page) document.querySelector('main')?.scrollTo({ top: 0 })
    shownPage.current = page
  }, [page])

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <ItemsPageHeader itemType={itemType} count={items.data?.count} />
      {items.isPending && <p className="text-muted-foreground">Loading {plural}…</p>}
      {items.isError && !items.data && (
        <ItemsError error={items.error} basePath={basePath} />
      )}
      {items.data && items.data.results.length === 0 && (
        <div className="rounded-lg border border-border bg-card p-8 text-center">
          <p className="text-muted-foreground">No {plural} yet.</p>
        </div>
      )}
      {items.data && items.data.results.length > 0 && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {items.data.results.map((item) => (
            <ItemCard key={item.id} item={item} />
          ))}
        </div>
      )}
      {items.data && (
        <Pagination currentPage={page} totalPages={items.data.total_pages} basePath={basePath} />
      )}
    </div>
  )
}

interface ItemsErrorProps {
  error: Error
  basePath: string
}

function ItemsError({ error, basePath }: ItemsErrorProps) {
  // DRF answers 404 for a page number past the last page.
  if (error instanceof ApiError && error.status === 404) {
    return (
      <div role="alert" className="space-y-2">
        <p>This page doesn&apos;t exist.</p>
        <Link to={basePath} className="text-primary underline underline-offset-4">
          Go to page 1
        </Link>
      </div>
    )
  }
  return (
    <p role="alert" className="text-destructive">
      Couldn&apos;t load your items. Try again later.
    </p>
  )
}

function UnknownType() {
  return (
    <div className="mx-auto max-w-6xl space-y-2">
      <h1 className="text-2xl font-bold">Page not found</h1>
      <p className="text-muted-foreground">There&apos;s no item type with that name.</p>
      <Link to="/dashboard" className="text-primary underline underline-offset-4">
        Back to the dashboard
      </Link>
    </div>
  )
}
