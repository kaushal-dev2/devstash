// Adapted from DevStash by Brad Traversy, MIT License.
import { createElement } from 'react'

import { getItemTypeIcon, typePluralLabel } from '@/lib/itemTypes'
import type { ItemType } from '@/types/itemType'

interface ItemsPageHeaderProps {
  itemType: ItemType
  /** Undefined while the first page loads. */
  count: number | undefined
}

// The "New <type>" button arrives with item create (step 20).
export function ItemsPageHeader({ itemType, count }: ItemsPageHeaderProps) {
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
    </div>
  )
}
