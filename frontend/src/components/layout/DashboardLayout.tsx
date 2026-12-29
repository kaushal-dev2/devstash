// Adapted from DevStash by Brad Traversy, MIT License.
import { useState } from 'react'
import { Outlet } from 'react-router'

import { ItemDrawerProvider } from '@/components/items/ItemDrawerProvider'
import { NewItemDialogProvider } from '@/components/items/NewItemDialogProvider'
import { NewCollectionDialogProvider } from '@/components/collections/NewCollectionDialogProvider'
import { MobileSidebar } from '@/components/layout/MobileSidebar'
import { Sidebar } from '@/components/layout/Sidebar'
import { TopBar } from '@/components/layout/TopBar'
import { SearchPaletteProvider } from '@/components/search/SearchPaletteProvider'
import { useSession } from '@/hooks/useAuth'
import { useSidebarCollections } from '@/hooks/useCollections'
import { useItemTypes } from '@/hooks/useItemTypes'
import type { SidebarCollections } from '@/types/collection'

const NO_COLLECTIONS: SidebarCollections = { favorites: [], recents: [] }

// The frame around every signed-in page: top bar, sidebar, and the page itself.
// Until the sidebar data loads, or if it fails, the sidebar gets empty lists and
// shows only its headings. RequireAuth wraps it, so there is always a user.
export function DashboardLayout() {
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false)
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false)
  const itemTypes = useItemTypes().data ?? []
  const collections = useSidebarCollections().data ?? NO_COLLECTIONS
  const user = useSession().data
  if (!user) return null

  return (
    <ItemDrawerProvider>
      <NewItemDialogProvider>
        <NewCollectionDialogProvider>
          <SearchPaletteProvider>
            <div className="flex h-svh flex-col">
              <TopBar onMenuClick={() => setIsMobileSidebarOpen(true)} />
              <div className="flex flex-1 overflow-hidden">
                <div className="hidden shrink-0 lg:block">
                  <Sidebar
                    isCollapsed={isSidebarCollapsed}
                    onToggle={() => setIsSidebarCollapsed((collapsed) => !collapsed)}
                    itemTypes={itemTypes}
                    collections={collections}
                    user={user}
                  />
                </div>

                <MobileSidebar
                  isOpen={isMobileSidebarOpen}
                  onClose={() => setIsMobileSidebarOpen(false)}
                  itemTypes={itemTypes}
                  collections={collections}
                  user={user}
                />

                <main className="flex-1 overflow-auto p-6">
                  <Outlet />
                </main>
              </div>
            </div>
          </SearchPaletteProvider>
        </NewCollectionDialogProvider>
      </NewItemDialogProvider>
    </ItemDrawerProvider>
  )
}
