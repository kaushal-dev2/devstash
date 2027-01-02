import { useQuery } from '@tanstack/react-query'

import { apiGet } from '@/api/client'
import { queryKeys } from '@/api/queryKeys'
import type { Me } from '@/types/plan'

/** The signed-in user's plan and usage. */
export function useMe() {
  return useQuery({ queryKey: queryKeys.me, queryFn: () => apiGet<Me>('/api/me/') })
}
