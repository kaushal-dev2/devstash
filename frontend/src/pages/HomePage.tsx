import { Link } from 'react-router'

import { ApiStatus } from '@/components/health/ApiStatus'
import { Button } from '@/components/ui/button'

// Placeholder: the real homepage is ported from DevStash in step 38.
export function HomePage() {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-6 p-6 text-center">
      <h1 className="text-3xl font-semibold tracking-tight">DevStash</h1>
      <p className="text-muted-foreground">
        One searchable hub for your snippets, prompts, commands, notes and links.
      </p>
      <ApiStatus />
      <Button asChild>
        <Link to="/dashboard">Go to dashboard</Link>
      </Button>
    </main>
  )
}
