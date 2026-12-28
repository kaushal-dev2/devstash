// Adapted from DevStash by Brad Traversy, MIT License.
import { Outlet } from 'react-router'

import { TopBar } from '@/components/layout/TopBar'

// The frame around every signed-in page: top bar, sidebar, and the page itself.
export function DashboardLayout() {
  return (
    <div className="flex h-svh flex-col">
      <TopBar />
      <div className="flex flex-1 overflow-hidden">
        {/* Desktop sidebar placeholder: slice 2 replaces it with the real sidebar. */}
        <aside className="hidden w-64 shrink-0 border-r border-border bg-card p-4 lg:block">
          <p className="text-sm text-muted-foreground">Sidebar</p>
        </aside>
        <main className="flex-1 overflow-auto p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
