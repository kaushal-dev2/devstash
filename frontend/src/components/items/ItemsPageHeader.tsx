// Adapted from DevStash by Brad Traversy, MIT License.
import { Plus } from 'lucide-react'
import { createElement } from 'react'

import { Button } from '@/components/ui/button'
import { useNewItemDialog } from '@/hooks/useNewItemDialog'
import { CREATABLE_TYPES, getItemTypeIcon, typePluralLabel } from '@/lib/itemTypes'
import type { ItemType } from '@/types/itemType'

interface ItemsPageHeaderProps {
  itemType: ItemType
  /** Undefined while the first page loads. */
  count: number | undefined
}

// "New <Type>" shows for the types the dialog can create (not files or images yet).
export function ItemsPageHeader({ itemType, count }: ItemsPageHeaderProps) {
  const { openNewItem } = useNewItemDialog()
  const creatable = (CREATABLE_TYPES as readonly string[]).includes(itemType.name)
  const label = `${itemType.name.charAt(0).toUpperCase()}${itemType.name.slice(1)}`

  return (
    <div className="flex items-center gap-3">
      <div
        className="flex size-10 items-center justify-center rounded-full"
        // DevStash's tint: the type colour with a "20" hex alpha (about 12%).
        style={{ backgroundColor: `${itemType.color}20` }}
      >
        {createElement(getItemTypeIcon(itemType.icon), {
          className: 'size-5',
          style: { color: itemType.color },
          'aria-hidden': true,
        })}
      </div>
      <div>
        <h1 className="text-2xl font-bold">{typePluralLabel(itemType.name)}</h1>
        <p className="text-muted-foreground">
          {count === undefined ? '\u00a0' : `${count} ${count === 1 ? 'item' : 'items'}`}
        </p>
      </div>
      {creatable && (
        <Button className="ml-auto" onClick={() => openNewItem(itemType.name)}>
          <Plus className="size-4" aria-hidden="true" />
          New {label}
        </Button>
      )}
    </div>
  )
}
