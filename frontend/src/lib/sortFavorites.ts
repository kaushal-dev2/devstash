// Adapted from DevStash by Brad Traversy, MIT License.
import type { FavoriteCollection, FavoriteItem } from '@/types/favorites'

export type CollectionSort = 'date-desc' | 'date-asc' | 'name-asc' | 'name-desc'
export type ItemSort = CollectionSort | 'type'

export interface SortOption<Sort extends string> {
  value: Sort
  label: string
}

export const COLLECTION_SORTS: SortOption<CollectionSort>[] = [
  { value: 'date-desc', label: 'Newest' },
  { value: 'date-asc', label: 'Oldest' },
  { value: 'name-asc', label: 'Name A–Z' },
  { value: 'name-desc', label: 'Name Z–A' },
]

export const ITEM_SORTS: SortOption<ItemSort>[] = [...COLLECTION_SORTS, { value: 'type', label: 'Type' }]

function byName(a: string, b: string): number {
  return a.localeCompare(b, undefined, { sensitivity: 'base' })
}

function byDate(a: string, b: string): number {
  return new Date(a).getTime() - new Date(b).getTime()
}

/** A sorted copy; the list from the server stays as it is. */
export function sortFavoriteItems(items: FavoriteItem[], sort: ItemSort): FavoriteItem[] {
  return [...items].sort((a, b) => {
    switch (sort) {
      case 'date-desc':
        return byDate(b.updated_at, a.updated_at)
      case 'date-asc':
        return byDate(a.updated_at, b.updated_at)
      case 'name-asc':
        return byName(a.title, b.title)
      case 'name-desc':
        return byName(b.title, a.title)
      case 'type':
        return byName(a.item_type.name, b.item_type.name) || byName(a.title, b.title)
    }
  })
}

/** A sorted copy; the list from the server stays as it is. */
export function sortFavoriteCollections(
  collections: FavoriteCollection[],
  sort: CollectionSort,
): FavoriteCollection[] {
  return [...collections].sort((a, b) => {
    switch (sort) {
      case 'date-desc':
        return byDate(b.updated_at, a.updated_at)
      case 'date-asc':
        return byDate(a.updated_at, b.updated_at)
      case 'name-asc':
        return byName(a.name, b.name)
      case 'name-desc':
        return byName(b.name, a.name)
    }
  })
}
