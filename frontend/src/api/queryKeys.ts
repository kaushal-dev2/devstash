// Every TanStack Query key in the app comes from here, never from inline arrays.
export const queryKeys = {
  health: ['health'] as const,
  auth: {
    session: ['auth', 'session'] as const,
    config: ['auth', 'config'] as const,
    githubReturn: ['auth', 'github-return'] as const,
    verifyEmail: (key: string) => ['auth', 'verify-email', key] as const,
    resetKey: (key: string) => ['auth', 'reset-key', key] as const,
  },
  dashboard: ['dashboard'] as const,
  itemTypes: ['item-types'] as const,
  items: {
    all: ['items'] as const,
    lists: ['items', 'list'] as const,
    list: (type: string, page: number) => ['items', 'list', type, page] as const,
    detail: (id: string) => ['items', 'detail', id] as const,
  },
  collections: {
    sidebar: ['collections', 'sidebar'] as const,
  },
}
