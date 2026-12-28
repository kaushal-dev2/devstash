import { useQuery } from '@tanstack/react-query'

import { apiGet } from '@/api/client'
import { queryKeys } from '@/api/queryKeys'
import type { ItemType } from '@/types/itemType'

/** The system item types with the signed-in user's item counts. */
export function useItemTypes() {
  return useQuery({
    queryKey: queryKeys.itemTypes,
    queryFn: () => apiGet<ItemType[]>('/api/item-types/'),
  })
}
