import { ImageOff } from 'lucide-react'
import { useState } from 'react'

import { downloadUrl } from '@/lib/uploads'

interface UploadImageProps {
  itemId: string
  /** Empty where the title is shown next to it, or a screen reader says it twice. */
  alt: string
  className?: string
}

/** An uploaded image, or a placeholder when it can't be loaded (an expired one, say). */
export function UploadImage({ itemId, alt, className }: UploadImageProps) {
  const [failed, setFailed] = useState(false)
  if (failed) {
    return (
      <div className="flex flex-col items-center gap-2 p-6 text-sm text-muted-foreground">
        <ImageOff className="size-6" aria-hidden="true" />
        Couldn&apos;t load the image
      </div>
    )
  }
  return (
    <img
      src={downloadUrl(itemId)}
      alt={alt}
      loading="lazy"
      className={className}
      onError={() => setFailed(true)}
    />
  )
}
