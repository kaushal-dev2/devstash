// Adapted from DevStash by Brad Traversy, MIT License.
import { Star } from 'lucide-react'
import { Link } from 'react-router'

import { Card, CardContent } from '@/components/ui/card'
import { getItemTypeIcon } from '@/lib/itemTypes'
import type { DashboardCollection } from '@/types/collection'

interface CollectionCardProps {
  collection: DashboardCollection
}

// Edit and Delete live on the collection's page; a favorite toggle comes in step 25.
export function CollectionCard({ collection }: CollectionCardProps) {
  const borderStyle = collection.dominant_color
    ? { borderLeftColor: collection.dominant_color }
    : undefined

  return (
    // The whole card is one link. Its label is just the name (and "favorite"), so
    // screen readers don't read out the description and counts as the link text.
    <Link
      to={`/collections/${collection.id}`}
      aria-label={collection.is_favorite ? `${collection.name} (favorite)` : collection.name}
      className="block rounded-xl focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
    >
      <Card
        className="h-full border-l-3 border-transparent py-0 transition-colors hover:bg-accent/40"
        style={borderStyle}
      >
        <CardContent className="gap-0 px-4 py-3">
          <div className="flex items-center gap-2">
            <h3 className="font-semibold">{collection.name}</h3>
            {collection.is_favorite && (
              <Star className="size-4 shrink-0 fill-yellow-500 text-yellow-500" aria-hidden="true" />
            )}
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            {collection.item_count} {collection.item_count === 1 ? 'item' : 'items'}
          </p>
          {collection.description && (
            <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">
              {collection.description}
            </p>
          )}
          {collection.item_types.length > 0 && (
            <div className="mt-3 flex items-center gap-2">
              {collection.item_types.map((itemType) => {
                const Icon = getItemTypeIcon(itemType.icon)
                return (
                  <Icon
                    key={itemType.name}
                    className="size-4"
                    style={{ color: itemType.color }}
                    aria-hidden="true"
                  />
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </Link>
  )
}
