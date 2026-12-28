import type { ReactNode } from 'react'
import { Navigate, useSearchParams } from 'react-router'

import { useSession } from '@/hooks/useAuth'
import { safeNextPath } from '@/lib/safeNext'

interface AuthPageGateProps {
  children: ReactNode
}

/**
 * For /sign-in and /register: once there's a session (already signed in, or
 * just signed in by the form), go to the safe ?next= path or the dashboard.
 */
export function AuthPageGate({ children }: AuthPageGateProps) {
  const session = useSession()
  const [searchParams] = useSearchParams()

  if (session.isPending) {
    return <p className="p-6 text-center text-muted-foreground">Loading…</p>
  }
  if (session.data) {
    return <Navigate to={safeNextPath(searchParams.get('next'))} replace />
  }
  return children
}
