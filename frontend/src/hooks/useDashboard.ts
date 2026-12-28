import { useQuery } from '@tanstack/react-query'

import { apiGet } from '@/api/client'
import { queryKeys } from '@/api/queryKeys'
import type { Dashboard } from '@/types/dashboard'

/** Everything the dashboard shows, in one call. */
export function useDashboard() {
  return useQuery({
    queryKey: queryKeys.dashboard,
    queryFn: () => apiGet<Dashboard>('/api/dashboard/'),
  })
}
