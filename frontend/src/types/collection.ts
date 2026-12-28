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

/** A type a collection holds, with how many of its items are that type. */
export interface CollectionTypeSummary extends ItemTypeSummary {
  count: number
}

/** GET /api/collections/: one card on /collections. */
export interface Collection {
  id: string
  name: string
  description: string
  is_favorite: boolean
  item_count: number
  /** Most-used type first. */
  item_types: CollectionTypeSummary[]
  dominant_color: string | null
  updated_at: string
}

/** GET /api/collections/{id}/: the collection page's header. */
export interface CollectionDetail extends Collection {
  created_at: string
}

export interface PaginatedCollections {
  count: number
  total_pages: number
  next: string | null
  previous: string | null
  results: Collection[]
}

/** POST /api/collections/, and PATCH with only the changed fields. */
export interface CollectionInput {
  name: string
  description: string
}

/** GET /api/collections/options/: one entry in the item form's picker. */
export interface CollectionOption {
  id: string
  name: string
}

