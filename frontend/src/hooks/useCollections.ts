import { useQuery } from '@tanstack/react-query'

import { apiGet } from '@/api/client'
import { queryKeys } from '@/api/queryKeys'
import type { SidebarCollections } from '@/types/collection'

/** The sidebar's favourite and recent collections. */
export function useSidebarCollections() {
  return useQuery({
    queryKey: queryKeys.collections.sidebar,
    queryFn: () => apiGet<SidebarCollections>('/api/collections/sidebar/'),
  })
}
