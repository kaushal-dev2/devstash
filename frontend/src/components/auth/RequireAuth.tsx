import { Navigate, Outlet, useLocation } from 'react-router'

import { useSession } from '@/hooks/useAuth'

/**
 * Wraps the signed-in pages. Signed out, it sends you to /sign-in and back here
 * afterwards. This is for convenience only: the API refuses signed-out requests
 * on its own, so hiding a page here protects nothing.
 */
export function RequireAuth() {
  const session = useSession()
  const location = useLocation()

  if (session.isPending) {
    return <p className="p-6 text-center text-muted-foreground">Loading…</p>
  }
  if (session.isError) {
    return (
      <p className="p-6 text-center text-destructive">
        Couldn&apos;t check your sign-in. Try again later.
      </p>
    )
  }
  if (!session.data) {
    const next = new URLSearchParams({ next: location.pathname + location.search })
    return <Navigate to={`/sign-in?${next}`} replace />
  }
  return <Outlet />
}
