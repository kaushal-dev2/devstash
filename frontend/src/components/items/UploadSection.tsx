// Adapted from DevStash by Brad Traversy, MIT License.
import { createElement } from 'react'

import { UploadImage } from '@/components/items/UploadImage'
import { fileIcon, formatFileSize } from '@/lib/uploads'
import type { ItemDetail } from '@/types/item'

interface UploadSectionProps {
  item: ItemDetail
}

/** An upload in the drawer: an image whole, or a file's icon, then its name and size. */
export function UploadSection({ item }: UploadSectionProps) {
  const isImage = item.item_type.name === 'image'
  return (
    <div className="overflow-hidden rounded-lg border border-border bg-muted/30">
      {isImage && (
        // A minimum height, so the section doesn't jump open when the image arrives.
        <div className="flex min-h-40 items-center justify-center border-b border-border bg-muted">
          <UploadImage
            itemId={item.id}
            alt={item.title}
            className="max-h-[60svh] max-w-full object-contain"
          />
        </div>
      )}
      <div className="flex items-center gap-3 p-3 text-sm">
        {!isImage &&
          createElement(fileIcon(item.file_name), {
            className: 'size-6 shrink-0 text-muted-foreground',
            'aria-hidden': true,
          })}
        <span className="min-w-0 flex-1 break-all">{item.file_name}</span>
        {item.file_size !== null && (
          <span className="shrink-0 text-muted-foreground">{formatFileSize(item.file_size)}</span>
        )}
      </div>
    </div>
  )
}
