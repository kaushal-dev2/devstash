// Adapted from DevStash by Brad Traversy, MIT License.
import { Star } from 'lucide-react'
import { useState } from 'react'

import { FavoriteCollectionRow } from '@/components/favorites/FavoriteCollectionRow'
import { FavoriteItemRow } from '@/components/favorites/FavoriteItemRow'
import { SortableSection } from '@/components/favorites/SortableSection'
import { Skeleton } from '@/components/ui/skeleton'
import { useFavorites } from '@/hooks/useFavorites'
import {
  COLLECTION_SORTS,
  type CollectionSort,
  ITEM_SORTS,
  type ItemSort,
  sortFavoriteCollections,
  sortFavoriteItems,
} from '@/lib/sortFavorites'
import type { FavoriteCollection, FavoriteItem } from '@/types/favorites'

/** /favorites: every favorite item and collection in compact, sortable lists. */
export function FavoritesPage() {
  const favorites = useFavorites()
  const data = favorites.data
  const total = data ? data.items.length + data.collections.length : undefined

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <div className="flex items-center gap-3">
        <Star className="size-6 fill-yellow-500 text-yellow-500" aria-hidden="true" />
        <h1 className="text-2xl font-semibold">Favorites</h1>
        {total !== undefined && <span className="text-muted-foreground">({total})</span>}
      </div>
      {favorites.isPending && <FavoritesSkeleton />}
      {favorites.isError && (
        <p role="alert" className="text-destructive">
          Couldn&apos;t load your favorites. Try again later.
        </p>
      )}
      {data && total === 0 && (
        <div className="rounded-lg border border-border bg-card p-8 text-center">
          <Star className="mx-auto mb-4 size-12 text-muted-foreground" aria-hidden="true" />
          <p className="text-muted-foreground">No favorites yet. Star items or collections to see them here.</p>
        </div>
      )}
      {data && data.items.length > 0 && <ItemSection items={data.items} />}
      {data && data.collections.length > 0 && <CollectionSection collections={data.collections} />}
    </div>
  )
}

interface ItemSectionProps {
  items: FavoriteItem[]
}

function ItemSection({ items }: ItemSectionProps) {
  const [sort, setSort] = useState<ItemSort>('date-desc')
  return (
    <SortableSection title="Items" count={items.length} sort={sort} onSortChange={setSort} options={ITEM_SORTS}>
      {sortFavoriteItems(items, sort).map((item) => (
        <FavoriteItemRow key={item.id} item={item} />
      ))}
    </SortableSection>
  )
}

interface CollectionSectionProps {
  collections: FavoriteCollection[]
}

function CollectionSection({ collections }: CollectionSectionProps) {
  const [sort, setSort] = useState<CollectionSort>('date-desc')
  return (
    <SortableSection
      title="Collections"
      count={collections.length}
      sort={sort}
      onSortChange={setSort}
      options={COLLECTION_SORTS}
    >
      {sortFavoriteCollections(collections, sort).map((collection) => (
        <FavoriteCollectionRow key={collection.id} collection={collection} />
      ))}
    </SortableSection>
  )
}

function FavoritesSkeleton() {
  return (
    <div className="space-y-2" role="status" aria-label="Loading favorites">
      {[0, 1, 2, 3].map((n) => (
        <Skeleton key={n} className="h-9" />
      ))}
    </div>
  )
}
