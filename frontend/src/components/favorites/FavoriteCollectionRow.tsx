// Adapted from DevStash by Brad Traversy, MIT License.
import { FolderOpen } from 'lucide-react'
import { Link } from 'react-router'

import { Badge } from '@/components/ui/badge'
import { formatRelativeDate } from '@/lib/format'
import type { FavoriteCollection } from '@/types/favorites'

interface FavoriteCollectionRowProps {
  collection: FavoriteCollection
}

/** One dense row: folder icon, name, item count, date. Links to the collection. */
export function FavoriteCollectionRow({ collection }: FavoriteCollectionRowProps) {
  const count = collection.item_count
  return (
    <li>
      <Link
        to={`/collections/${collection.id}`}
        className="flex items-center gap-3 px-3 py-2 transition-colors hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        <FolderOpen className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        <span className="min-w-0 flex-1 truncate font-mono text-sm">{collection.name}</span>
        <Badge variant="secondary" className="shrink-0 font-mono text-xs">
          {count} {count === 1 ? 'item' : 'items'}
        </Badge>
        <span className="hidden shrink-0 font-mono text-xs text-muted-foreground sm:inline">
          {formatRelativeDate(collection.updated_at)}
        </span>
      </Link>
    </li>
  )
}
