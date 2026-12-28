// Adapted from DevStash by Brad Traversy, MIT License.
import { LogOut, Settings, User as UserIcon } from 'lucide-react'
import { Link, useNavigate } from 'react-router'

import { UserAvatar } from '@/components/shared/UserAvatar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useSignOut } from '@/hooks/useAuth'
import type { SessionUser } from '@/types/auth'

interface UserMenuProps {
  user: SessionUser
  /** Only the avatar shows, as in the collapsed sidebar. */
  collapsed?: boolean
  /** Called when a menu entry navigates, so the mobile drawer can close. */
  onNavigate?: () => void
}

// The user button at the bottom of the sidebar and the drawer, with its menu.
export function UserMenu({ user, collapsed = false, onNavigate }: UserMenuProps) {
  const signOut = useSignOut()
  const navigate = useNavigate()

  function handleSignOut(event: Event) {
    event.preventDefault() // keep the menu open while "Signing out…" shows
    // On failure (say, no network) nothing changes: still signed in, try again.
    signOut.mutate(undefined, {
      onSuccess: () => {
        onNavigate?.()
        navigate('/sign-in', { replace: true })
      },
    })
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        {collapsed ? (
          <button
            type="button"
            className="flex w-full justify-center"
            aria-label="Open user menu"
            title={user.email}
          >
            <UserAvatar name={user.email} />
          </button>
        ) : (
          <button
            type="button"
            className="flex w-full items-center gap-3 rounded-md p-1 hover:bg-accent"
          >
            <UserAvatar name={user.email} />
            {/* Accounts have no name yet (step 12 decision), so the email alone. */}
            <p className="flex-1 truncate text-left text-sm font-medium">{user.email}</p>
          </button>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuItem asChild>
          <Link to="/profile" onClick={onNavigate}>
            <UserIcon className="mr-2 size-4" aria-hidden="true" />
            Profile
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link to="/settings" onClick={onNavigate}>
            <Settings className="mr-2 size-4" aria-hidden="true" />
            Settings
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          disabled={signOut.isPending}
          onSelect={handleSignOut}
        >
          <LogOut className="mr-2 size-4" aria-hidden="true" />
          {signOut.isPending ? 'Signing out…' : 'Sign out'}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
