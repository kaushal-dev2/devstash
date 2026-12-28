import { Link, useParams, useSearchParams } from 'react-router'

import { ApiError } from '@/api/client'
import { CollectionHeader } from '@/components/collections/CollectionHeader'
import { ItemCard } from '@/components/dashboard/ItemCard'
import { Pagination } from '@/components/shared/Pagination'
import { Skeleton } from '@/components/ui/skeleton'
import { useCollection } from '@/hooks/useCollections'
import { useCollectionItems } from '@/hooks/useItems'
import { useScrollTopOnPageChange } from '@/hooks/useScrollTopOnPageChange'
import { pageFromQuery } from '@/lib/pagination'
import { ItemsError } from '@/pages/ItemsPage'

/** /collections/:id: one collection's header and its items, 21 to a page. */
export function CollectionPage() {
  const { id = '' } = useParams()
  const collection = useCollection(id)

  if (collection.isPending) return <CollectionSkeleton />
  if (collection.isError) {
    if (collection.error instanceof ApiError && collection.error.status === 404) return <CollectionNotFound />
    return (
      <p role="alert" className="text-destructive">
        Couldn&apos;t load this collection. Try again later.
      </p>
    )
  }
  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <CollectionHeader collection={collection.data} />
      <CollectionItems collectionId={id} />
    </div>
  )
}

interface CollectionItemsProps {
  collectionId: string
}

function CollectionItems({ collectionId }: CollectionItemsProps) {
  const [searchParams] = useSearchParams()
  const page = pageFromQuery(searchParams.get('page'))
  const items = useCollectionItems(collectionId, page)
  const basePath = `/collections/${collectionId}`
  useScrollTopOnPageChange(page)

  return (
    <>
      {items.isPending && <p className="text-muted-foreground">Loading items…</p>}
      {items.isError && !items.data && <ItemsError error={items.error} basePath={basePath} />}
      {items.data && items.data.results.length === 0 && (
        <div className="rounded-lg border border-border bg-card p-8 text-center">
          <p className="text-muted-foreground">
            No items in this collection yet. Add them from an item&apos;s Edit form.
          </p>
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
    </>
  )
}

function CollectionSkeleton() {
  return (
    <div className="mx-auto max-w-6xl space-y-8" role="status" aria-label="Loading collection">
      <div className="space-y-3">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((n) => (
          <Skeleton key={n} className="h-24" />
        ))}
      </div>
    </div>
  )
}

function CollectionNotFound() {
  return (
    <div className="mx-auto max-w-6xl space-y-2">
      <h1 className="text-2xl font-bold">Collection not found</h1>
      <p className="text-muted-foreground">It may have been deleted, or the link is wrong.</p>
      <Link to="/collections" className="text-primary underline underline-offset-4">
        All collections
      </Link>
    </div>
  )
}
