import { useQuery } from '@tanstack/react-query'

import { ApiError, apiGet } from '@/api/client'
import { queryKeys } from '@/api/queryKeys'
import type { Health } from '@/types/health'

export type ApiState = 'checking' | 'ok' | 'database-unreachable' | 'server-unreachable'

export function useHealth() {
  return useQuery({
    queryKey: queryKeys.health,
    queryFn: () => apiGet<Health>('/api/health/'),
  })
}

/** Turn the health query's result into one of the states the UI shows. */
export function toApiState(data: Health | undefined, error: unknown): ApiState {
  if (data?.status === 'ok') return 'ok'
  if (
    error instanceof ApiError &&
    error.status === 503 &&
    (error.data as Partial<Health> | undefined)?.database === 'unreachable'
  ) {
    return 'database-unreachable'
  }
  if (error) return 'server-unreachable'
  return 'checking'
}
