// Adapted from DevStash by Brad Traversy, MIT License.
import {
  FilePlus,
  FolderOpen,
  FolderPlus,
  Menu,
  Plus,
  Search,
  Sparkles,
  Star,
} from 'lucide-react'
import { Link } from 'react-router'

import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

interface TopBarProps {
  onMenuClick?: () => void
}

// Search (step 26) and the New Item / New Collection dialogs (steps 20 and 23)
// are display only for now.
export function TopBar({ onMenuClick }: TopBarProps) {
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

      <button
        type="button"
        className="relative mx-auto hidden h-9 max-w-md min-w-0 flex-1 items-center rounded-md border border-input bg-background px-3 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground md:flex"
      >
        <Search className="mr-2 size-4 shrink-0" aria-hidden="true" />
        <span className="flex-1 truncate text-left">Search items...</span>
        {/* Hidden on tablets, where the top bar is tight. */}
        <kbd className="pointer-events-none hidden h-5 shrink-0 items-center gap-1 rounded border border-border bg-muted px-1.5 font-mono text-xs font-medium select-none lg:flex">
          Ctrl K
        </kbd>
      </button>

      <div className="flex-1 md:hidden" />
      <Button variant="ghost" size="icon" className="shrink-0 md:hidden" aria-label="Search">
        <Search className="size-5" />
      </Button>

      <div className="flex shrink-0 items-center gap-1 md:gap-2">
        <Button variant="ghost" size="sm" asChild className="text-muted-foreground">
          <Link to="/upgrade">
            <Sparkles className="mr-1 size-4" aria-hidden="true" />
            Upgrade
          </Link>
        </Button>

        <Button variant="ghost" size="icon" asChild>
          <Link to="/favorites" aria-label="Favorites" title="Favorites">
            <Star className="size-5" />
          </Link>
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="icon" className="md:hidden" aria-label="Create new">
              <Plus className="size-5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem>
              <FilePlus className="mr-2 size-4" aria-hidden="true" />
              New Item
            </DropdownMenuItem>
            <DropdownMenuItem>
              <FolderPlus className="mr-2 size-4" aria-hidden="true" />
              New Collection
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <Button variant="outline" size="sm" className="hidden md:inline-flex">
          New Collection
        </Button>
        <Button size="sm" className="hidden md:inline-flex">
          New Item
        </Button>
      </div>
    </header>
  )
}
