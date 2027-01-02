// Adapted from DevStash by Brad Traversy, MIT License.
import { ImageOff } from 'lucide-react'
import { useState } from 'react'

import { ItemTitle } from '@/components/dashboard/ItemCard'
import { ExpiryBadge } from '@/components/items/ExpiryBadge'
import { Card } from '@/components/ui/card'
import { useItemDrawer } from '@/hooks/useItemDrawer'
import { downloadUrl } from '@/lib/uploads'
import type { ItemSummary } from '@/types/item'

interface ImageCardProps {
  item: ItemSummary
}

/** An image in the gallery: a 16:9 thumbnail with its title. Clicking opens the drawer. */
export function ImageCard({ item }: ImageCardProps) {
  const { openItem } = useItemDrawer()
  return (
    <Card className="group relative gap-0 overflow-hidden py-0">
      <button
        type="button"
        className="absolute inset-0 z-10 cursor-pointer rounded-[inherit] outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
        onClick={() => openItem(item.id)}
        aria-label={`Open ${item.title}`}
      />
      <Thumbnail id={item.id} />
      <div className="space-y-2 p-3">
        <ItemTitle item={item} />
        {item.expires_at && <ExpiryBadge expiresAt={item.expires_at} />}
      </div>
    </Card>
  )
}

interface ThumbnailProps {
  id: string
}

function Thumbnail({ id }: ThumbnailProps) {
  const [failed, setFailed] = useState(false)
  return (
    <div className="flex aspect-video items-center justify-center overflow-hidden bg-muted">
      {failed ? (
        <div className="flex flex-col items-center gap-2 text-sm text-muted-foreground">
          <ImageOff className="size-6" aria-hidden="true" />
          Couldn&apos;t load the image
        </div>
      ) : (
        <img
          src={downloadUrl(id)}
          // Empty: the title is right below, so a screen reader would say it twice.
          alt=""
          loading="lazy"
          className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
          onError={() => setFailed(true)}
        />
      )}
    </div>
  )
}
