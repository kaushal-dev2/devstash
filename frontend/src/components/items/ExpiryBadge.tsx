import { Clock } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { useMinutesLeft } from '@/hooks/useExpiry'

interface ExpiryBadgeProps {
  /** ISO 8601; the item's `expires_at`. */
  expiresAt: string
}

/** "Deletes in 42 min", counting down while it's on screen. */
export function ExpiryBadge({ expiresAt }: ExpiryBadgeProps) {
  const minutes = useMinutesLeft(expiresAt)
  return (
    <Badge variant="outline" className="border-yellow-500/40 text-yellow-500">
      <Clock aria-hidden="true" />
      {minutes > 0 ? `Deletes in ${minutes} min` : 'Deletes in under a minute'}
    </Badge>
  )
}
