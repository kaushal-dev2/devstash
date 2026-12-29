// Adapted from DevStash by Brad Traversy, MIT License.
import { createElement } from 'react'

import { Badge } from '@/components/ui/badge'
import { useItemDrawer } from '@/hooks/useItemDrawer'
import { formatRelativeDate } from '@/lib/format'
import { getItemTypeIcon } from '@/lib/itemTypes'
import type { FavoriteItem } from '@/types/favorites'

interface FavoriteItemRowProps {
  item: FavoriteItem
}

/** One dense row: type icon, title, type badge, date. Opens the drawer. */
export function FavoriteItemRow({ item }: FavoriteItemRowProps) {
  const { openItem } = useItemDrawer()
  const color = item.item_type.color

  return (
    <li>
      <button
        type="button"
        onClick={() => openItem(item.id)}
        className="flex w-full items-center gap-3 px-3 py-2 text-left transition-colors hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        {createElement(getItemTypeIcon(item.item_type.icon), {
          className: 'size-4 shrink-0',
          style: { color },
          'aria-hidden': true,
        })}
        <span className="min-w-0 flex-1 truncate font-mono text-sm">{item.title}</span>
        <Badge
          variant="outline"
          className="shrink-0 font-mono text-xs capitalize"
          style={{ borderColor: color, color }}
        >
          {item.item_type.name}
        </Badge>
        <span className="hidden shrink-0 font-mono text-xs text-muted-foreground sm:inline">
          {formatRelativeDate(item.updated_at)}
        </span>
      </button>
    </li>
  )
}
