import { Link, useParams, useSearchParams } from 'react-router'

import { ApiError } from '@/api/client'
import { ItemCard } from '@/components/dashboard/ItemCard'
import { FileRow } from '@/components/items/FileRow'
import { ImageCard } from '@/components/items/ImageCard'
import { ItemsPageHeader } from '@/components/items/ItemsPageHeader'
import { UploadNotice } from '@/components/items/UploadNotice'
import { Pagination } from '@/components/shared/Pagination'
import { useItems } from '@/hooks/useItems'
import { useItemTypes } from '@/hooks/useItemTypes'
import { useScrollTopOnPageChange } from '@/hooks/useScrollTopOnPageChange'
import { isUploadType, typeFromRoute } from '@/lib/itemTypes'
import { pageFromQuery } from '@/lib/pagination'
import type { ItemSummary } from '@/types/item'
import type { ItemType } from '@/types/itemType'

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

  useScrollTopOnPageChange(page)

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <ItemsPageHeader itemType={itemType} count={items.data?.count} />
      {isUploadType(itemType.name) && <UploadNotice />}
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
        <ItemList type={itemType.name} items={items.data.results} />
      )}
      {items.data && (
        <Pagination currentPage={page} totalPages={items.data.total_pages} basePath={basePath} />
      )}
    </div>
  )
}

interface ItemListProps {
  type: string
  items: ItemSummary[]
}

/** Files as rows, images as a gallery, every other type as cards. */
function ItemList({ type, items }: ItemListProps) {
  if (type === 'file') {
    return (
      <ul className="space-y-3">
        {items.map((item) => (
          <FileRow key={item.id} item={item} />
        ))}
      </ul>
    )
  }
  const ItemTile = type === 'image' ? ImageCard : ItemCard
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
      {items.map((item) => (
        <ItemTile key={item.id} item={item} />
      ))}
    </div>
  )
}

interface ItemsErrorProps {
  error: Error
  basePath: string
  /** What the list holds, for the message: "items" or "collections". */
  what?: string
}

export function ItemsError({ error, basePath, what = 'items' }: ItemsErrorProps) {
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
      Couldn&apos;t load your {what}. Try again later.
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
