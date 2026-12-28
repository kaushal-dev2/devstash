// Adapted from DevStash by Brad Traversy, MIT License.
import { FolderOpen } from 'lucide-react'
import { useSearchParams } from 'react-router'

import { CollectionCard } from '@/components/dashboard/CollectionCard'
import { Pagination } from '@/components/shared/Pagination'
import { useCollections } from '@/hooks/useCollections'
import { useScrollTopOnPageChange } from '@/hooks/useScrollTopOnPageChange'
import { pageFromQuery } from '@/lib/pagination'
import { ItemsError } from '@/pages/ItemsPage'

/** /collections: the user's collections, newest first, 21 to a page. */
export function CollectionsPage() {
  const [searchParams] = useSearchParams()
  const page = pageFromQuery(searchParams.get('page'))
  const collections = useCollections(page)
  useScrollTopOnPageChange(page)

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <div className="flex items-center gap-3">
        <FolderOpen className="size-6 text-muted-foreground" aria-hidden="true" />
        <h1 className="text-2xl font-semibold">Collections</h1>
        {collections.data && <span className="text-muted-foreground">({collections.data.count})</span>}
      </div>
      {collections.isPending && <p className="text-muted-foreground">Loading collections…</p>}
      {collections.isError && !collections.data && (
        <ItemsError error={collections.error} basePath="/collections" what="collections" />
      )}
      {collections.data && collections.data.results.length === 0 && (
        <div className="rounded-lg border border-border bg-card p-8 text-center">
          <p className="text-muted-foreground">No collections yet. Create your first one!</p>
        </div>
      )}
      {collections.data && collections.data.results.length > 0 && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {collections.data.results.map((collection) => (
            <CollectionCard key={collection.id} collection={collection} />
          ))}
        </div>
      )}
      {collections.data && (
        <Pagination currentPage={page} totalPages={collections.data.total_pages} basePath="/collections" />
      )}
    </div>
  )
}
