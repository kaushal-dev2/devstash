import { useQuery } from '@tanstack/react-query'

import { apiGet } from '@/api/client'
import { queryKeys } from '@/api/queryKeys'
import type { Favorites } from '@/types/favorites'

/** Every favorite item and collection, for /favorites. */
export function useFavorites() {
  return useQuery({
    queryKey: queryKeys.favorites,
    queryFn: () => apiGet<Favorites>('/api/favorites/'),
  })
}
