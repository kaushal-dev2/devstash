// Mock data for the UI shell. Step 9 replaces it with the API.
// Values follow DevStash's mock data and the dashboard screenshot.
import type { SidebarCollections } from '@/types/collection'
import type { ItemType } from '@/types/itemType'
import type { User } from '@/types/user'

export const MOCK_USER: User = {
  email: 'demo@devstash.io',
  name: 'John Doe',
}

export const MOCK_ITEM_TYPES: ItemType[] = [
  { id: 1, name: 'snippet', icon: 'Code', color: '#3b82f6', is_system: true, count: 24 },
  { id: 2, name: 'prompt', icon: 'Sparkles', color: '#8b5cf6', is_system: true, count: 18 },
  { id: 3, name: 'command', icon: 'Terminal', color: '#f97316', is_system: true, count: 15 },
  { id: 4, name: 'note', icon: 'StickyNote', color: '#fde047', is_system: true, count: 12 },
  { id: 5, name: 'file', icon: 'File', color: '#6b7280', is_system: true, count: 5 },
  { id: 6, name: 'image', icon: 'Image', color: '#ec4899', is_system: true, count: 3 },
  { id: 7, name: 'link', icon: 'Link', color: '#10b981', is_system: true, count: 8 },
]

export const MOCK_SIDEBAR_COLLECTIONS: SidebarCollections = {
  favorites: [
    {
      id: '6f1c2b1e-0001-4c3a-9a1e-000000000001',
      name: 'React Patterns',
      item_count: 12,
      is_favorite: true,
      dominant_color: '#3b82f6',
    },
    {
      id: '6f1c2b1e-0003-4c3a-9a1e-000000000003',
      name: 'Context Files',
      item_count: 5,
      is_favorite: true,
      dominant_color: '#6b7280',
    },
    {
      id: '6f1c2b1e-0005-4c3a-9a1e-000000000005',
      name: 'Git Commands',
      item_count: 15,
      is_favorite: true,
      dominant_color: '#f97316',
    },
  ],
  recents: [
    {
      id: '6f1c2b1e-0002-4c3a-9a1e-000000000002',
      name: 'Python Snippets',
      item_count: 8,
      is_favorite: false,
      dominant_color: '#3b82f6',
    },
    {
      id: '6f1c2b1e-0004-4c3a-9a1e-000000000004',
      name: 'Interview Prep',
      item_count: 24,
      is_favorite: false,
      dominant_color: '#fde047',
    },
    {
      id: '6f1c2b1e-0006-4c3a-9a1e-000000000006',
      name: 'AI Prompts',
      item_count: 18,
      is_favorite: false,
      dominant_color: '#8b5cf6',
    },
  ],
}
