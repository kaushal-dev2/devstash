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
  me: ['me'] as const,
  plans: ['plans'] as const,
  dashboard: ['dashboard'] as const,
  favorites: ['favorites'] as const,
  itemTypes: ['item-types'] as const,
  search: (q: string) => ['search', q] as const,
  items: {
    all: ['items'] as const,
    lists: ['items', 'list'] as const,
    details: ['items', 'detail'] as const,
    list: (type: string, page: number) => ['items', 'list', type, page] as const,
    collection: (id: string, page: number) => ['items', 'list', 'collection', id, page] as const,
    detail: (id: string) => ['items', 'detail', id] as const,
  },
  collections: {
    all: ['collections'] as const,
    sidebar: ['collections', 'sidebar'] as const,
    list: (page: number) => ['collections', 'list', page] as const,
    detail: (id: string) => ['collections', 'detail', id] as const,
    options: ['collections', 'options'] as const,
  },
}
