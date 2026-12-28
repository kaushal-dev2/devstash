// Adapted from DevStash by Brad Traversy, MIT License.
import { LogOut, Settings, User as UserIcon } from 'lucide-react'
import { Link } from 'react-router'

import { UserAvatar } from '@/components/shared/UserAvatar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import type { User } from '@/types/user'

interface UserMenuProps {
  user: User
  /** Only the avatar shows, as in the collapsed sidebar. */
  collapsed?: boolean
  /** Called when a menu entry navigates, so the mobile drawer can close. */
  onNavigate?: () => void
}

// The user button at the bottom of the sidebar and the drawer, with its menu.
export function UserMenu({ user, collapsed = false, onNavigate }: UserMenuProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        {collapsed ? (
          <button
            type="button"
            className="flex w-full justify-center"
            aria-label="Open user menu"
            title={user.name}
          >
            <UserAvatar name={user.name} />
          </button>
        ) : (
          <button
            type="button"
            className="flex w-full items-center gap-3 rounded-md p-1 hover:bg-accent"
          >
            <UserAvatar name={user.name} />
            <div className="flex-1 overflow-hidden text-left">
              <p className="truncate text-sm font-medium">{user.name}</p>
              <p className="truncate text-xs text-muted-foreground">{user.email}</p>
            </div>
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
        {/* Display only: signing out comes with allauth in step 12. */}
        <DropdownMenuItem variant="destructive">
          <LogOut className="mr-2 size-4" aria-hidden="true" />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
