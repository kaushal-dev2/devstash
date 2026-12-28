import { cn } from '@/lib/utils'
import { type ApiState, toApiState, useHealth } from '@/hooks/useHealth'

const LABELS: Record<ApiState, string> = {
  checking: 'Checking the API…',
  ok: 'API: ok',
  'database-unreachable': 'API: database unreachable',
  'server-unreachable': "API: can't reach the server",
}

const DOT_COLORS: Record<ApiState, string> = {
  checking: 'bg-muted-foreground',
  ok: 'bg-emerald-500',
  'database-unreachable': 'bg-amber-500',
  'server-unreachable': 'bg-destructive',
}

export function ApiStatus() {
  const { data, error } = useHealth()
  const state = toApiState(data, error)

  return (
    <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
      <span aria-hidden="true" className={cn('size-2 rounded-full', DOT_COLORS[state])} />
      {LABELS[state]}
    </p>
  )
}
