// Adapted from DevStash by Brad Traversy, MIT License.
import { Search } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { useSearchPalette } from '@/hooks/useSearchPalette'

// Opens the search palette: a wide box from 768px, and a search icon below that.
export function SearchTrigger() {
  const { openSearch } = useSearchPalette()
  return (
    <>
      <button
        type="button"
        onClick={openSearch}
        aria-label="Search items and collections"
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
      <Button
        variant="ghost"
        size="icon"
        className="shrink-0 md:hidden"
        aria-label="Search"
        onClick={openSearch}
      >
        <Search className="size-5" />
      </Button>
    </>
  )
}
