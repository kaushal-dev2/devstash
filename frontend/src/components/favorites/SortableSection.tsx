// Adapted from DevStash by Brad Traversy, MIT License.
import type { ReactNode } from 'react'

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import type { SortOption } from '@/lib/sortFavorites'

interface SortableSectionProps<Sort extends string> {
  title: string
  count: number
  sort: Sort
  onSortChange: (sort: Sort) => void
  options: SortOption<Sort>[]
  children: ReactNode
}

/** A titled list with its count and a sort picker, rows separated by lines. */
export function SortableSection<Sort extends string>({
  title,
  count,
  sort,
  onSortChange,
  options,
  children,
}: SortableSectionProps<Sort>) {
  const headingId = `favorites-${title.toLowerCase()}`
  return (
    <section aria-labelledby={headingId}>
      <div className="mb-2 flex items-center justify-between">
        <h2 id={headingId} className="text-sm font-medium tracking-wider text-muted-foreground uppercase">
          {title} ({count})
        </h2>
        <Select value={sort} onValueChange={(value) => onSortChange(value as Sort)}>
          <SelectTrigger size="sm" className="h-7 gap-1.5 font-mono text-xs" aria-label={`Sort ${title.toLowerCase()}`}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {options.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <ul className="divide-y divide-border rounded-md border border-border bg-card">{children}</ul>
    </section>
  )
}
