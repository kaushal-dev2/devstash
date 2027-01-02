// Adapted from DevStash by Brad Traversy, MIT License.
import { Download } from 'lucide-react'
import { createElement } from 'react'

import { ItemTitle } from '@/components/dashboard/ItemCard'
import { ExpiryBadge } from '@/components/items/ExpiryBadge'
import { Button } from '@/components/ui/button'
import { useItemDrawer } from '@/hooks/useItemDrawer'
import { downloadUrl, fileIcon, formatFileSize } from '@/lib/uploads'
import type { ItemSummary } from '@/types/item'

interface FileRowProps {
  item: ItemSummary
}

/** A file in the list. Clicking the row opens the drawer; Download sits above that
 * click area, so it never does. */
export function FileRow({ item }: FileRowProps) {
  const { openItem } = useItemDrawer()
  const color = item.item_type.color
  return (
    <li className="relative flex items-center gap-4 rounded-lg border border-border bg-card p-4 transition-colors hover:bg-muted/50">
      <button
        type="button"
        className="absolute inset-0 z-10 cursor-pointer rounded-[inherit] outline-none focus-visible:ring-2 focus-visible:ring-ring"
        onClick={() => openItem(item.id)}
        aria-label={`Open ${item.title}`}
      />
      <div
        className="flex size-10 shrink-0 items-center justify-center rounded-lg"
        style={{ backgroundColor: `${color}20` }}
      >
        {createElement(fileIcon(item.file_name), {
          className: 'size-5',
          style: { color },
          'aria-hidden': true,
        })}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
        <div className="min-w-0 flex-1">
          <ItemTitle item={item} />
          {/* Only the name is cut, so a long one never hides the size. */}
          <p className="flex gap-2 text-sm text-muted-foreground">
            <span className="truncate">{item.file_name}</span>
            {item.file_size !== null && (
              <span className="shrink-0">{formatFileSize(item.file_size)}</span>
            )}
          </p>
        </div>
        {item.expires_at && <ExpiryBadge expiresAt={item.expires_at} />}
      </div>
      <Button variant="ghost" size="icon" className="z-20" asChild>
        <a href={downloadUrl(item.id)} download aria-label={`Download ${item.file_name}`}>
          <Download className="size-4" aria-hidden="true" />
        </a>
      </Button>
    </li>
  )
}
