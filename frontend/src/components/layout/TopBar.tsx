// Adapted from DevStash by Brad Traversy, MIT License.
import { FolderOpen, Menu, Sparkles, Star } from 'lucide-react'
import { Link } from 'react-router'

import { CreateActions } from '@/components/layout/CreateActions'
import { SearchTrigger } from '@/components/layout/SearchTrigger'
import { Button } from '@/components/ui/button'
import { useMe } from '@/hooks/useMe'

interface TopBarProps {
  onMenuClick?: () => void
}

export function TopBar({ onMenuClick }: TopBarProps) {
  const me = useMe()

  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b border-border px-3 md:gap-4 md:px-6">
      <Button
        variant="ghost"
        size="icon"
        className="shrink-0 lg:hidden"
        onClick={onMenuClick}
        aria-label="Open navigation"
      >
        <Menu className="size-5" />
      </Button>

      <Link to="/dashboard" className="flex shrink-0 items-center gap-2">
        <FolderOpen className="size-6 text-primary" aria-hidden="true" />
        <span className="hidden text-lg font-semibold md:inline">DevStash</span>
        <span className="sr-only md:hidden">DevStash</span>
      </Link>

      <SearchTrigger />

      <div className="flex shrink-0 items-center gap-1 md:gap-2">
        {/* Only once the plan is known, so it never flashes up for Pro users. */}
        {me.data?.plan === 'free' && (
          <Button variant="ghost" size="sm" asChild className="text-muted-foreground">
            <Link to="/upgrade">
              <Sparkles className="mr-1 size-4" aria-hidden="true" />
              Upgrade
            </Link>
          </Button>
        )}

        <Button variant="ghost" size="icon" asChild>
          <Link to="/favorites" aria-label="Favorites" title="Favorites">
            <Star className="size-5" />
          </Link>
        </Button>

        <CreateActions />
      </div>
    </header>
  )
}
