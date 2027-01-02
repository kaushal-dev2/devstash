import { useQuery } from '@tanstack/react-query'

import { apiGet } from '@/api/client'
import { queryKeys } from '@/api/queryKeys'
import type { Me } from '@/types/plan'

interface UseMeOptions {
  /** Ask again every so many milliseconds; false for not at all. */
  refetchInterval?: number | false
}

/** The signed-in user's plan and usage. */
export function useMe({ refetchInterval = false }: UseMeOptions = {}) {
  return useQuery({
    queryKey: queryKeys.me,
    queryFn: () => apiGet<Me>('/api/me/'),
    refetchInterval,
  })
}
