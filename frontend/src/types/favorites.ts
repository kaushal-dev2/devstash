import type { ItemTypeSummary } from '@/types/itemType'

/** An item row on /favorites. */
export interface FavoriteItem {
  id: string
  title: string
  item_type: ItemTypeSummary
  updated_at: string
}

/** A collection row on /favorites. */
export interface FavoriteCollection {
  id: string
  name: string
  item_count: number
  updated_at: string
}

/** GET /api/favorites/: every favorite, newest first. */
export interface Favorites {
  items: FavoriteItem[]
  collections: FavoriteCollection[]
}
