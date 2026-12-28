import { QueryClient } from '@tanstack/react-query'

import { ApiError } from '@/api/client'

const MAX_RETRIES = 1

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Retry once, and never on 4xx errors: those won't change on a second try.
      retry: (failureCount, error) => {
        if (error instanceof ApiError && error.status >= 400 && error.status < 500) {
          return false
        }
        return failureCount < MAX_RETRIES
      },
    },
  },
})
