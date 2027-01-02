import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { apiDelete, apiGet, apiPatch, apiPost } from '@/api/client'
import { queryKeys } from '@/api/queryKeys'
import { useFlagToggle } from '@/hooks/useFlagToggle'
import type {
  CollectionDetail,
  CollectionInput,
  CollectionOption,
  PaginatedCollections,
  SidebarCollections,
} from '@/types/collection'

function collectionUrl(id: string): string {
  return `/api/collections/${encodeURIComponent(id)}/`
}

/** The sidebar's favourite and recent collections. */
export function useSidebarCollections() {
  return useQuery({
    queryKey: queryKeys.collections.sidebar,
    queryFn: () => apiGet<SidebarCollections>('/api/collections/sidebar/'),
  })
}

/** One page of the user's collections for /collections. The last page stays on
 * screen while the next loads. */
export function useCollections(page: number) {
  return useQuery({
    queryKey: queryKeys.collections.list(page),
    queryFn: () =>
      apiGet<PaginatedCollections>(page > 1 ? `/api/collections/?page=${page}` : '/api/collections/'),
    placeholderData: keepPreviousData,
  })
}

/** One collection, for its page's header. */
export function useCollection(id: string) {
  return useQuery({
    queryKey: queryKeys.collections.detail(id),
    queryFn: () => apiGet<CollectionDetail>(collectionUrl(id)),
  })
}

/** Every collection's id and name, for the item form's picker. */
export function useCollectionOptions() {
  return useQuery({
    queryKey: queryKeys.collections.options,
    queryFn: () => apiGet<CollectionOption[]>('/api/collections/options/'),
  })
}

/** After any collection change: every collection query (lists, pages, sidebar,
 * picker) and the dashboard refetch in the background. */
function refreshCollections(queryClient: ReturnType<typeof useQueryClient>): void {
  void queryClient.invalidateQueries({ queryKey: queryKeys.collections.all })
  void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard })
}

export function useCreateCollection() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: CollectionInput) => apiPost<CollectionDetail>('/api/collections/', input),
    onSuccess: () => {
      refreshCollections(queryClient)
      void queryClient.invalidateQueries({ queryKey: queryKeys.me })
    },
  })
}

/** Rename a collection or change its description. Open drawers refetch too,
 * since they name the item's collections. */
export function useUpdateCollection(id: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: Partial<CollectionInput>) => apiPatch<CollectionDetail>(collectionUrl(id), input),
    onSuccess: (collection) => {
      queryClient.setQueryData(queryKeys.collections.detail(id), collection)
      refreshCollections(queryClient)
      void queryClient.invalidateQueries({ queryKey: queryKeys.items.details })
    },
  })
}

/** Delete a collection (its items stay). Its page's query is dropped rather than
 * refetched, which would only 404. */
export function useDeleteCollection() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => apiDelete(collectionUrl(id)),
    onSuccess: (_data, id) => {
      queryClient.removeQueries({ queryKey: queryKeys.collections.detail(id), exact: true })
      refreshCollections(queryClient)
      void queryClient.invalidateQueries({ queryKey: queryKeys.me })
      void queryClient.invalidateQueries({ queryKey: queryKeys.items.details })
    },
  })
}

/** Favorite or unfavorite a collection, optimistically. The sidebar's Favorites
 * group, the dashboard and the favorites page refetch. */
export function useToggleCollectionFavorite(id: string) {
  return useFlagToggle({
    detailKey: queryKeys.collections.detail(id),
    url: `${collectionUrl(id)}toggle-favorite/`,
    flag: 'is_favorite',
    refresh: [queryKeys.collections.all, queryKeys.dashboard, queryKeys.favorites],
  })
}

