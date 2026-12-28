// Adapted from DevStash by Brad Traversy, MIT License.
import { Pin } from 'lucide-react'

import { ItemCard } from '@/components/dashboard/ItemCard'
import { cn } from '@/lib/utils'
import type { ItemSummary } from '@/types/item'

interface PinnedItemsProps {
  items: ItemSummary[]
}

export function PinnedItems({ items }: PinnedItemsProps) {
  if (items.length === 0) {
    return null
  }

  return (
    <section aria-labelledby="dashboard-pinned">
      <div className="mb-4 flex items-center gap-2">
        <Pin className="size-4 text-muted-foreground" aria-hidden="true" />
        <h2 id="dashboard-pinned" className="text-lg font-semibold">
          Pinned
        </h2>
      </div>
      {/* A single pinned item uses the full width. */}
      <div className={cn('grid grid-cols-1 gap-4', items.length > 1 && 'md:grid-cols-2')}>
        {items.map((item) => (
          <ItemCard key={item.id} item={item} />
        ))}
      </div>
    </section>
  )
}
