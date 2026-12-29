// Adapted from DevStash by Brad Traversy, MIT License.
import { Pencil, Star, Trash2 } from 'lucide-react'
import { createElement, useState } from 'react'
import { toast } from 'sonner'

import { DeleteCollectionDialog } from '@/components/collections/DeleteCollectionDialog'
import { EditCollectionDialog } from '@/components/collections/EditCollectionDialog'
import { Button } from '@/components/ui/button'
import { useToggleCollectionFavorite } from '@/hooks/useCollections'
import { toFormErrors } from '@/lib/formErrors'
import { getItemTypeIcon, typePluralLabel } from '@/lib/itemTypes'
import { cn } from '@/lib/utils'
import type { CollectionDetail } from '@/types/collection'

interface CollectionHeaderProps {
  collection: CollectionDetail
}

/** A collection page's title row (with its favorite star toggle), description
 * and type counts, with Edit and Delete. */
export function CollectionHeader({ collection }: CollectionHeaderProps) {
  const [editing, setEditing] = useState(0) // counts openings, to reset the form
  const [editOpen, setEditOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const count = collection.item_count

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold">{collection.name}</h1>
        <FavoriteStar collection={collection} />
        <span className="text-muted-foreground">
          ({count} {count === 1 ? 'item' : 'items'})
        </span>
        <div className="ml-auto flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setEditing((n) => n + 1)
              setEditOpen(true)
            }}
          >
            <Pencil className="size-4" aria-hidden="true" />
            Edit
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="hover:text-destructive"
            onClick={() => setDeleteOpen(true)}
          >
            <Trash2 className="size-4" aria-hidden="true" />
            Delete
          </Button>
        </div>
      </div>
      {collection.description && <p className="text-muted-foreground">{collection.description}</p>}
      {collection.item_types.length > 0 && (
        <ul className="flex flex-wrap items-center gap-3 pt-1" aria-label="Item types">
          {collection.item_types.map((itemType) => (
            <li key={itemType.name} className="flex items-center gap-1" title={typePluralLabel(itemType.name)}>
              {createElement(getItemTypeIcon(itemType.icon), {
                className: 'size-4',
                style: { color: itemType.color },
                'aria-hidden': true,
              })}
              <span className="text-xs text-muted-foreground">
                {itemType.count}
                <span className="sr-only"> {typePluralLabel(itemType.name)}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
      <EditCollectionDialog
        key={editing}
        collection={collection}
        open={editOpen}
        onClose={() => setEditOpen(false)}
      />
      <DeleteCollectionDialog collection={collection} open={deleteOpen} onOpenChange={setDeleteOpen} />
    </div>
  )
}

function FavoriteStar({ collection }: CollectionHeaderProps) {
  const toggle = useToggleCollectionFavorite(collection.id)
  const on = collection.is_favorite
  const label = on ? 'Remove from favorites' : 'Add to favorites'

  return (
    <Button
      variant="ghost"
      size="icon"
      className="size-8"
      // A pressed-state button keeps one name; the tooltip says what a click does.
      aria-label="Favorite"
      title={label}
      aria-pressed={on}
      onClick={() =>
        toggle.mutate(undefined, {
          onSuccess: (now) => toast.success(now ? 'Added to favorites' : 'Removed from favorites'),
          onError: (error) =>
            toast.error(toFormErrors(error).general ?? 'The favorite could not be changed.'),
        })
      }
    >
      <Star
        className={cn('size-5', on ? 'fill-yellow-500 text-yellow-500' : 'text-muted-foreground')}
        aria-hidden="true"
      />
    </Button>
  )
}

