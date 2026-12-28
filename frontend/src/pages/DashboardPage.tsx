import { StatsCards } from '@/components/dashboard/StatsCards'
import { MOCK_DASHBOARD } from '@/lib/mockData'

// Mock data until step 9 loads /api/dashboard/.
export function DashboardPage() {
  const dashboard = MOCK_DASHBOARD

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground">Your developer knowledge hub</p>
      </div>

      <StatsCards stats={dashboard.stats} />
    </div>
  )
}
