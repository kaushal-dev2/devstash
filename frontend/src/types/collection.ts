import type { ItemTypeSummary } from '@/types/itemType'

// A collection as the sidebar lists it.
export interface SidebarCollection {
  id: string
  name: string
  item_count: number
  is_favorite: boolean
  /** Colour of the collection's most common item type, or null when it is empty. */
  dominant_color: string | null
}

export interface SidebarCollections {
  favorites: SidebarCollection[]
  recents: SidebarCollection[]
}

// A collection card on the dashboard: the sidebar fields plus what the card shows.
export interface DashboardCollection extends SidebarCollection {
  description: string
  /** The types of the items it holds, one entry per type. */
  item_types: ItemTypeSummary[]
}
