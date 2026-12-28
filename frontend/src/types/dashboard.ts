import type { DashboardCollection } from '@/types/collection'
import type { ItemSummary } from '@/types/item'

export interface DashboardStats {
  total_items: number
  total_collections: number
  favorite_items: number
  favorite_collections: number
}

// GET /api/dashboard/ (step 9): everything the dashboard shows, in one call.
export interface Dashboard {
  stats: DashboardStats
  collections: DashboardCollection[]
  pinned_items: ItemSummary[]
  recent_items: ItemSummary[]
}
