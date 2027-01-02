import { type QueryClient, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { apiDelete, apiGet, apiPatch, apiPost } from '@/api/client'
import { queryKeys } from '@/api/queryKeys'
import { useFlagToggle } from '@/hooks/useFlagToggle'
import type {
  ItemCreateInput,
  ItemDetail,
  ItemUpdateInput,
  PaginatedItems,
  UploadInput,
  UploadResult,
} from '@/types/item'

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

/** One page of a collection's items, all types, pinned first. */
export function useCollectionItems(collectionId: string, page: number) {
  return useQuery({
    queryKey: queryKeys.items.collection(collectionId, page),
    queryFn: () => {
      const params = new URLSearchParams({ collection: collectionId })
      if (page > 1) params.set('page', String(page))
      return apiGet<PaginatedItems>(`/api/items/?${params}`)
    },
    placeholderData: (previous, previousQuery) =>
      previousQuery?.queryKey[3] === collectionId ? previous : undefined,
  })
}

/** One item in full, for the drawer. Fetches nothing while `id` is null. */
export function useItem(id: string | null) {
  return useQuery({
    queryKey: queryKeys.items.detail(id ?? ''),
    queryFn: () => apiGet<ItemDetail>(itemUrl(id ?? '')),
    enabled: id !== null,
  })
}

/** After a new item: every item list, the dashboard and the sidebar's type counts
 * refetch, so it shows everywhere. The refetches run in the background (no promise
 * returned), so the dialog closes as soon as the save works. */
function refreshAfterCreate(queryClient: QueryClient): void {
  void queryClient.invalidateQueries({ queryKey: queryKeys.items.all })
  void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard })
  void queryClient.invalidateQueries({ queryKey: queryKeys.itemTypes })
  // Collection counts, type summaries and order change with the item.
  void queryClient.invalidateQueries({ queryKey: queryKeys.collections.all })
}

/** Create an item from text or a URL. */
export function useCreateItem() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: ItemCreateInput) => apiPost<ItemDetail>('/api/items/', input),
    onSuccess: () => {
      refreshAfterCreate(queryClient)
      // The plan's usage. Uploads don't count towards it.
      void queryClient.invalidateQueries({ queryKey: queryKeys.me })
    },
  })
}

/** Create a file or image item by uploading its file. */
export function useUploadFile() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ type, file, title, description }: UploadInput) => {
      const form = new FormData()
      form.append('type', type)
      form.append('title', title)
      form.append('description', description)
      form.append('file', file)
      return apiPost<UploadResult>('/api/uploads/', form)
    },
    onSuccess: () => refreshAfterCreate(queryClient),
  })
}

function itemUrl(id: string): string {
  return `/api/items/${encodeURIComponent(id)}/`
}

/** Edit an item. The saved item goes straight into the drawer's query; item lists
 * and the dashboard refetch in the background, since the title, order or tags shown
 * there may have changed. */
export function useUpdateItem(id: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: ItemUpdateInput) => apiPatch<ItemDetail>(itemUrl(id), input),
    onSuccess: (item) => {
      queryClient.setQueryData(queryKeys.items.detail(id), item)
      void queryClient.invalidateQueries({ queryKey: queryKeys.items.lists })
      void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard })
      void queryClient.invalidateQueries({ queryKey: queryKeys.collections.all })
    },
  })
}

/** Delete an item for good. Its detail query is dropped rather than refetched (it
 * would only 404); lists, the dashboard, the sidebar's type counts and the plan's
 * usage refetch. */
export function useDeleteItem() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => apiDelete(itemUrl(id)),
    onSuccess: (_data, id) => {
      queryClient.removeQueries({ queryKey: queryKeys.items.detail(id), exact: true })
      void queryClient.invalidateQueries({ queryKey: queryKeys.items.lists })
      void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard })
      void queryClient.invalidateQueries({ queryKey: queryKeys.itemTypes })
      void queryClient.invalidateQueries({ queryKey: queryKeys.collections.all })
      void queryClient.invalidateQueries({ queryKey: queryKeys.me })
    },
  })
}

/** Lists (pinned order), the dashboard (pinned section, stats) and favorites
 * show an item's flags. */
const ITEM_FLAG_REFRESH = [queryKeys.items.lists, queryKeys.dashboard, queryKeys.favorites]

/** Favorite or unfavorite an item, optimistically. */
export function useToggleItemFavorite(id: string) {
  return useFlagToggle({
    detailKey: queryKeys.items.detail(id),
    url: `${itemUrl(id)}toggle-favorite/`,
    flag: 'is_favorite',
    refresh: ITEM_FLAG_REFRESH,
  })
}

/** Pin or unpin an item, optimistically. */
export function useToggleItemPin(id: string) {
  return useFlagToggle({
    detailKey: queryKeys.items.detail(id),
    url: `${itemUrl(id)}toggle-pin/`,
    flag: 'is_pinned',
    refresh: ITEM_FLAG_REFRESH,
  })
}

