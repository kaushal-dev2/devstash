import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import type { ReactElement, ReactNode } from 'react'

/** A fresh client per test: no shared cache, no retry delays. */
export function createTestQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
}

interface QueryWrapperProps {
  children: ReactNode
}

/** Wrapper for renderHook and render: gives the tree its own QueryClient. */
export function createQueryWrapper() {
  const client = createTestQueryClient()
  return function QueryWrapper({ children }: QueryWrapperProps) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>
  }
}

export function renderWithQueryClient(ui: ReactElement) {
  return render(ui, { wrapper: createQueryWrapper() })
}
