import { Link } from 'react-router'

import { ApiError } from '@/api/client'
import { CollectionsSection } from '@/components/dashboard/CollectionsSection'
import { PinnedItems } from '@/components/dashboard/PinnedItems'
import { RecentItems } from '@/components/dashboard/RecentItems'
import { StatsCards } from '@/components/dashboard/StatsCards'
import { useDashboard } from '@/hooks/useDashboard'

export function DashboardPage() {
  const { data: dashboard, error, isPending } = useDashboard()

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground">Your developer knowledge hub</p>
      </div>

      {isPending && <p className="text-muted-foreground">Loading your dashboard…</p>}
      {/* After a failed background refetch the old data stays; keep showing it. */}
      {error && !dashboard && <DashboardError error={error} />}
      {dashboard && (
        <>
          <StatsCards stats={dashboard.stats} />
          <CollectionsSection collections={dashboard.collections} />
          <PinnedItems items={dashboard.pinned_items} />
          <RecentItems items={dashboard.recent_items} />
        </>
      )}
    </div>
  )
}

interface DashboardErrorProps {
  error: Error
}

function DashboardError({ error }: DashboardErrorProps) {
  // DRF answers 403 when no one is signed in (session auth sends no 401 challenge).
  // RequireAuth normally redirects first; this covers a session that ends mid-visit.
  if (error instanceof ApiError && error.status === 403) {
    return (
      <div className="space-y-2">
        <p>You&apos;re signed out.</p>
        <Link to="/sign-in?next=%2Fdashboard" className="text-primary underline underline-offset-4">
          Sign in again
        </Link>
      </div>
    )
  }
  return <p className="text-destructive">Couldn&apos;t load your dashboard. Try again later.</p>
}
