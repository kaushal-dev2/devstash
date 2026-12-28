// Every TanStack Query key in the app comes from here, never from inline arrays.
export const queryKeys = {
  health: ['health'] as const,
  auth: {
    session: ['auth', 'session'] as const,
  },
  dashboard: ['dashboard'] as const,
  itemTypes: ['item-types'] as const,
  collections: {
    sidebar: ['collections', 'sidebar'] as const,
  },
}
