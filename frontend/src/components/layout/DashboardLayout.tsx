// Adapted from DevStash by Brad Traversy, MIT License.
import { useState } from 'react'
import { Outlet } from 'react-router'

import { MobileSidebar } from '@/components/layout/MobileSidebar'
import { Sidebar } from '@/components/layout/Sidebar'
import { TopBar } from '@/components/layout/TopBar'
import { MOCK_ITEM_TYPES, MOCK_SIDEBAR_COLLECTIONS, MOCK_USER } from '@/lib/mockData'

// The frame around every signed-in page: top bar, sidebar, and the page itself.
// The sidebar data is mock data until step 9; the user comes from the session in step 12.
export function DashboardLayout() {
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false)
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false)

  return (
    <div className="flex h-svh flex-col">
      <TopBar onMenuClick={() => setIsMobileSidebarOpen(true)} />
      <div className="flex flex-1 overflow-hidden">
        <div className="hidden shrink-0 lg:block">
          <Sidebar
            isCollapsed={isSidebarCollapsed}
            onToggle={() => setIsSidebarCollapsed((collapsed) => !collapsed)}
            itemTypes={MOCK_ITEM_TYPES}
            collections={MOCK_SIDEBAR_COLLECTIONS}
            user={MOCK_USER}
          />
        </div>

        <MobileSidebar
          isOpen={isMobileSidebarOpen}
          onClose={() => setIsMobileSidebarOpen(false)}
          itemTypes={MOCK_ITEM_TYPES}
          collections={MOCK_SIDEBAR_COLLECTIONS}
          user={MOCK_USER}
        />

        <main className="flex-1 overflow-auto p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
