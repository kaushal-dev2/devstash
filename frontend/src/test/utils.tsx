import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen } from '@testing-library/react'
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

/** Pick an option from a Radix Select by its label and the option's name. */
export async function chooseOption(label: string, option: string): Promise<void> {
  fireEvent.keyDown(screen.getByLabelText(label), { key: 'Enter' })
  fireEvent.click(await screen.findByRole('option', { name: option }))
}
