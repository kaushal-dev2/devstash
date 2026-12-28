// Adapted from DevStash by Brad Traversy, MIT License.
import { PanelLeft, PanelLeftClose } from 'lucide-react'

import { SidebarNav } from '@/components/layout/SidebarNav'
import { UserMenu } from '@/components/layout/UserMenu'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import type { SessionUser } from '@/types/auth'
import type { SidebarCollections } from '@/types/collection'
import type { ItemType } from '@/types/itemType'

interface SidebarProps {
  isCollapsed: boolean
  onToggle: () => void
  itemTypes: ItemType[]
  collections: SidebarCollections
  user: SessionUser
}

// The desktop sidebar (1024px and wider). Smaller screens use MobileSidebar.
export function Sidebar({ isCollapsed, onToggle, itemTypes, collections, user }: SidebarProps) {
  const ToggleIcon = isCollapsed ? PanelLeft : PanelLeftClose

  return (
    <aside
      className={cn(
        'flex h-full flex-col overflow-hidden border-r border-border bg-card transition-all duration-300',
        isCollapsed ? 'w-16' : 'w-64',
      )}
    >
      <div
        className={cn(
          'flex h-14 shrink-0 items-center border-b border-border px-4',
          isCollapsed ? 'justify-center' : 'justify-between',
        )}
      >
        {!isCollapsed && (
          <span className="text-sm font-medium text-muted-foreground">Navigation</span>
        )}
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={onToggle}
          aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-expanded={!isCollapsed}
        >
          <ToggleIcon className="size-4" />
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        <SidebarNav itemTypes={itemTypes} collections={collections} collapsed={isCollapsed} />
      </div>

      <div className="border-t border-border p-4">
        <UserMenu user={user} collapsed={isCollapsed} />
      </div>
    </aside>
  )
}
