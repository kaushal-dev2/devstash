import { Link } from 'react-router'

import { Button } from '@/components/ui/button'

// Placeholder: the dashboard layout comes in roadmap step 5.
export function DashboardPage() {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-6 p-6 text-center">
      <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
      <p className="text-muted-foreground">The dashboard layout arrives in step 5.</p>
      <Button variant="outline" asChild>
        <Link to="/">Back home</Link>
      </Button>
    </main>
  )
}
