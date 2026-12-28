import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { apiGet, apiPost } from '@/api/client'
import { queryKeys } from '@/api/queryKeys'
import type { ItemCreateInput, ItemDetail, PaginatedItems } from '@/types/item'

/** The URL for one page of a type's items; page 1 has no `page`. */
export function itemsUrl(type: string, page: number): string {
  const params = new URLSearchParams({ type })
  if (page > 1) params.set('page', String(page))
  return `/api/items/?${params}`
}

/** One page of the user's items of a type. While another page of the same
 * type loads, the last one stays on screen; a different type starts empty, so
 * one type's items never show under another's name. */
export function useItems(type: string, page: number) {
  return useQuery({
    queryKey: queryKeys.items.list(type, page),
    queryFn: () => apiGet<PaginatedItems>(itemsUrl(type, page)),
    placeholderData: (previous, previousQuery) =>
      previousQuery?.queryKey[2] === type ? previous : undefined,
  })
}

/** One item in full, for the drawer. Fetches nothing while `id` is null. */
export function useItem(id: string | null) {
  return useQuery({
    queryKey: queryKeys.items.detail(id ?? ''),
    queryFn: () => apiGet<ItemDetail>(`/api/items/${encodeURIComponent(id ?? '')}/`),
    enabled: id !== null,
  })
}

/** Create an item. Afterwards every item list, the dashboard and the sidebar's
 * type counts refetch, so the new item shows everywhere. The refetches run in the
 * background (no promise returned), so the dialog closes as soon as the save works. */
export function useCreateItem() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: ItemCreateInput) => apiPost<ItemDetail>('/api/items/', input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.items.all })
      void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard })
      void queryClient.invalidateQueries({ queryKey: queryKeys.itemTypes })
    },
  })
}
