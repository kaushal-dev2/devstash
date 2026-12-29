import type { ItemTypeSummary } from '@/types/itemType'

/** An item result in the search palette. */
export interface SearchItem {
  id: string
  title: string
  item_type: ItemTypeSummary
  /** The description, URL or first content line, at most 80 characters. */
  preview: string
}

/** A collection result in the search palette. */
export interface SearchCollection {
  id: string
  name: string
  item_count: number
}

/** GET /api/search/?q=: up to 10 items and 5 collections, title matches first. */
export interface SearchResults {
  items: SearchItem[]
  collections: SearchCollection[]
}
