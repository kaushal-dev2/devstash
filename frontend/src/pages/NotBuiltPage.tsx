import { Link, useLocation } from 'react-router'

import { Button } from '@/components/ui/button'

// Shown inside the dashboard layout for app pages a later roadmap step builds.
export function NotBuiltPage() {
  const { pathname } = useLocation()

  return (
    <div className="flex flex-col items-start gap-4">
      <h1 className="text-2xl font-semibold tracking-tight">Not built yet</h1>
      <p className="text-muted-foreground">
        <code className="rounded bg-muted px-1.5 py-0.5 text-sm">{pathname}</code> comes in
        a later step of the roadmap.
      </p>
      <Button variant="outline" asChild>
        <Link to="/dashboard">Back to dashboard</Link>
      </Button>
    </div>
  )
}
