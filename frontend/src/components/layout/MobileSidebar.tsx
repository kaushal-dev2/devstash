// Adapted from DevStash by Brad Traversy, MIT License.
import { SidebarNav } from '@/components/layout/SidebarNav'
import { UserMenu } from '@/components/layout/UserMenu'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import type { SessionUser } from '@/types/auth'
import type { SidebarCollections } from '@/types/collection'
import type { ItemType } from '@/types/itemType'

interface MobileSidebarProps {
  isOpen: boolean
  onClose: () => void
  itemTypes: ItemType[]
  collections: SidebarCollections
  user: SessionUser
}

// The sidebar as a left-side drawer, for screens narrower than 1024px.
export function MobileSidebar({
  isOpen,
  onClose,
  itemTypes,
  collections,
  user,
}: MobileSidebarProps) {
  return (
    <Sheet
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
    >
      <SheetContent side="left" className="w-64 gap-0 p-0">
        <SheetHeader className="border-b border-border p-4">
          <SheetTitle className="text-left text-sm font-medium text-muted-foreground">
            Navigation
          </SheetTitle>
          {/* Radix warns when a dialog has no description; screen readers read this one. */}
          <SheetDescription className="sr-only">
            Item types, collections and your account
          </SheetDescription>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto p-4">
          <SidebarNav itemTypes={itemTypes} collections={collections} onLinkClick={onClose} />
        </div>

        <div className="border-t border-border p-4">
          <UserMenu user={user} onNavigate={onClose} />
        </div>
      </SheetContent>
    </Sheet>
  )
}
