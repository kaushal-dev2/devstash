import type { CollectionDetail, PaginatedCollections } from '@/types/collection'

export const MOCK_COLLECTION: CollectionDetail = {
  id: 'col-1',
  name: 'React Patterns',
  description: 'Hooks and components',
  is_favorite: true,
  item_count: 3,
  item_types: [
    { name: 'snippet', icon: 'Code', color: '#3b82f6', count: 2 },
    { name: 'note', icon: 'StickyNote', color: '#fde047', count: 1 },
  ],
  dominant_color: '#3b82f6',
  updated_at: '2026-01-20T10:00:00Z',
  created_at: '2026-01-15T10:00:00Z',
}

export function collectionsPage(overrides: Partial<PaginatedCollections> = {}): PaginatedCollections {
  return {
    count: 2,
    total_pages: 1,
    next: null,
    previous: null,
    results: [MOCK_COLLECTION, { ...MOCK_COLLECTION, id: 'col-2', name: 'Python', is_favorite: false, item_types: [] }],
    ...overrides,
  }
}
