import { useQuery } from '@tanstack/react-query'

import { apiGet } from '@/api/client'
import { queryKeys } from '@/api/queryKeys'
import type { Plan } from '@/types/plan'

/** The Free and Pro plans, with their prices and limits. */
export function usePlans() {
  return useQuery({
    queryKey: queryKeys.plans,
    queryFn: () => apiGet<Plan[]>('/api/billing/plans/'),
  })
}
