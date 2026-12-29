import { keepPreviousData, useQuery } from '@tanstack/react-query'

import { apiGet } from '@/api/client'
import { queryKeys } from '@/api/queryKeys'
import type { SearchResults } from '@/types/search'

/** The fewest characters worth asking the server about. */
export const SEARCH_MIN_LENGTH = 2

/** Search results for `query` once it has 2 or more characters. The last
 * results stay in `data` while the next ones load. */
export function useSearch(query: string) {
  const q = query.trim()
  return useQuery({
    queryKey: queryKeys.search(q),
    queryFn: () => apiGet<SearchResults>(`/api/search/?q=${encodeURIComponent(q)}`),
    enabled: q.length >= SEARCH_MIN_LENGTH,
    placeholderData: keepPreviousData,
  })
}
