// Adapted from DevStash by Brad Traversy, MIT License.
import { Clock } from 'lucide-react'

import { ItemCard } from '@/components/dashboard/ItemCard'
import type { ItemSummary } from '@/types/item'

interface RecentItemsProps {
  items: ItemSummary[]
}

export function RecentItems({ items }: RecentItemsProps) {
  if (items.length === 0) {
    return null
  }

  return (
    <section aria-labelledby="dashboard-recent">
      <div className="mb-4 flex items-center gap-2">
        <Clock className="size-4 text-muted-foreground" aria-hidden="true" />
        <h2 id="dashboard-recent" className="text-lg font-semibold">
          Recent Items
        </h2>
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {items.map((item) => (
          <ItemCard key={item.id} item={item} />
        ))}
      </div>
    </section>
  )
}
