import type { ComponentProps } from 'react'
import { Link } from 'react-router'

import { Button } from '@/components/ui/button'
import { useSession } from '@/hooks/useAuth'
import { cn } from '@/lib/utils'

interface AccountLinkProps extends Pick<ComponentProps<typeof Button>, 'size' | 'className'> {
  /** What a signed-out visitor reads. */
  label: string
}

/**
 * The main button: to /register, or to the dashboard for a signed-in user.
 * Until the session is known it shows the signed-out button, so the page never
 * waits for the API.
 */
export function AccountLink({ label, size, className }: AccountLinkProps) {
  const isSignedIn = Boolean(useSession().data)
  return (
    <Button
      asChild
      size={size}
      className={cn(
        'bg-linear-to-r from-blue-700 to-blue-600 text-white hover:from-blue-600 hover:to-blue-500',
        className,
      )}
    >
      <Link to={isSignedIn ? '/dashboard' : '/register'}>
        {isSignedIn ? 'Go to dashboard' : label}
      </Link>
    </Button>
  )
}
