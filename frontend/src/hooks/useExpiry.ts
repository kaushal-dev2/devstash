import { type QueryClient, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'

import { queryKeys } from '@/api/queryKeys'

const MINUTE_MS = 60_000
// Ask a little after the expiry, so the server agrees that it has passed.
const GRACE_MS = 2_000

/** How long until the minutes change, or until the next refetch once they can't. */
function nextDelay(end: number): number {
  const left = end - Date.now()
  if (left >= MINUTE_MS) return (left % MINUTE_MS) + 1
  if (left + GRACE_MS > 0) return left + GRACE_MS
  // Still on screen after a refetch: this browser's clock is ahead of the server's.
  return MINUTE_MS
}

/** Everything that shows or counts items; the expired one is gone from all of it. An
 * open drawer's item refetches too, and its 404 tells the drawer. */
function refreshAfterExpiry(queryClient: QueryClient): void {
  void queryClient.invalidateQueries({ queryKey: queryKeys.items.all })
  void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard })
  void queryClient.invalidateQueries({ queryKey: queryKeys.itemTypes })
  void queryClient.invalidateQueries({ queryKey: queryKeys.collections.all })
  void queryClient.invalidateQueries({ queryKey: queryKeys.favorites })
}

/** Whole minutes until an upload expires (0 in the last minute), kept up to date.
 * Once it has expired, the lists refetch, so it leaves the screen by itself. */
export function useMinutesLeft(expiresAt: string): number {
  const queryClient = useQueryClient()
  const end = Date.parse(expiresAt)
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    let timer = window.setTimeout(tick, nextDelay(end))
    function tick() {
      setNow(Date.now())
      if (Date.now() >= end + GRACE_MS) refreshAfterExpiry(queryClient)
      timer = window.setTimeout(tick, nextDelay(end))
    }
    return () => window.clearTimeout(timer)
  }, [end, queryClient])

  return Math.max(0, Math.floor((end - now) / MINUTE_MS))
}
