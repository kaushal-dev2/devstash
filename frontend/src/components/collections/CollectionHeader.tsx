// Adapted from DevStash by Brad Traversy, MIT License.
import { Pencil, Star, Trash2 } from 'lucide-react'
import { createElement, useState } from 'react'

import { DeleteCollectionDialog } from '@/components/collections/DeleteCollectionDialog'
import { EditCollectionDialog } from '@/components/collections/EditCollectionDialog'
import { Button } from '@/components/ui/button'
import { getItemTypeIcon, typePluralLabel } from '@/lib/itemTypes'
import type { CollectionDetail } from '@/types/collection'

interface CollectionHeaderProps {
  collection: CollectionDetail
}

/** A collection page's title row, description and type counts, with Edit and
 * Delete. The favorite star only shows; toggling it comes in step 25. */
export function CollectionHeader({ collection }: CollectionHeaderProps) {
  const [editing, setEditing] = useState(0) // counts openings, to reset the form
  const [editOpen, setEditOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const count = collection.item_count

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold">{collection.name}</h1>
        {collection.is_favorite && (
          <span title="Favorite">
            <Star className="size-5 fill-yellow-500 text-yellow-500" aria-hidden="true" />
            <span className="sr-only">Favorite</span>
          </span>
        )}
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
