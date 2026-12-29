import { type QueryKey, useMutation, useQueryClient } from '@tanstack/react-query'

import { apiPost } from '@/api/client'

type Flag = 'is_favorite' | 'is_pinned'

interface FlagToggleOptions {
  /** The cached object the button reads (an item's or a collection's detail). */
  detailKey: QueryKey
  /** The toggle endpoint, e.g. /api/items/<id>/toggle-pin/. */
  url: string
  flag: Flag
  /** Queries that show the flag elsewhere and refetch once the server answers. */
  refresh: QueryKey[]
}

/** POST a toggle endpoint with an optimistic update: the cached object flips at
 * once, goes back if the request fails, and takes the server's value when it
 * answers. Clicks on one toggle run one after another (`scope`), so each flips
 * the value the last one left. Resolves to the new value. */
export function useFlagToggle({ detailKey, url, flag, refresh }: FlagToggleOptions) {
  const queryClient = useQueryClient()
  return useMutation({
    scope: { id: url },
    mutationFn: async () => (await apiPost<Record<Flag, boolean>>(url))[flag],
    onMutate: async () => {
      // A refetch landing now would overwrite the optimistic value.
      await queryClient.cancelQueries({ queryKey: detailKey })
      const previous = queryClient.getQueryData<Record<Flag, boolean>>(detailKey)
      if (previous) queryClient.setQueryData(detailKey, { ...previous, [flag]: !previous[flag] })
      return { previous }
    },
    onError: (_error, _variables, context) => {
      if (context?.previous) queryClient.setQueryData(detailKey, context.previous)
    },
    onSuccess: (value) => {
      queryClient.setQueryData<Record<Flag, boolean>>(detailKey, (current) =>
        current ? { ...current, [flag]: value } : current,
      )
    },
    onSettled: () => {
      for (const queryKey of refresh) void queryClient.invalidateQueries({ queryKey })
    },
  })
}
