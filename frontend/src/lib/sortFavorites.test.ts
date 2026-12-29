import { describe, expect, it } from 'vitest'

import { sortFavoriteCollections, sortFavoriteItems } from '@/lib/sortFavorites'
import type { FavoriteCollection, FavoriteItem } from '@/types/favorites'

function item(title: string, type: string, updated_at: string): FavoriteItem {
  return { id: title, title, item_type: { name: type, icon: 'Code', color: '#fff' }, updated_at }
}

const ITEMS = [
  item('beta', 'snippet', '2026-01-02T00:00:00Z'),
  item('Alpha', 'note', '2026-01-03T00:00:00Z'),
  item('gamma', 'note', '2026-01-01T00:00:00Z'),
]

const COLLECTIONS: FavoriteCollection[] = [
  { id: '1', name: 'Python', item_count: 1, updated_at: '2026-01-01T00:00:00Z' },
  { id: '2', name: 'go', item_count: 2, updated_at: '2026-01-05T00:00:00Z' },
]

function titles(items: FavoriteItem[]): string[] {
  return items.map((i) => i.title)
}

describe('sortFavoriteItems', () => {
  it.each([
    ['date-desc', ['Alpha', 'beta', 'gamma']],
    ['date-asc', ['gamma', 'beta', 'Alpha']],
    ['name-asc', ['Alpha', 'beta', 'gamma']],
    ['name-desc', ['gamma', 'beta', 'Alpha']],
    ['type', ['Alpha', 'gamma', 'beta']],
  ] as const)('sorts by %s', (sort, expected) => {
    expect(titles(sortFavoriteItems(ITEMS, sort))).toEqual(expected)
  })

  it('leaves the original list alone', () => {
    sortFavoriteItems(ITEMS, 'name-asc')

    expect(titles(ITEMS)).toEqual(['beta', 'Alpha', 'gamma'])
  })
})

describe('sortFavoriteCollections', () => {
  it.each([
    ['date-desc', ['go', 'Python']],
    ['date-asc', ['Python', 'go']],
    ['name-asc', ['go', 'Python']],
    ['name-desc', ['Python', 'go']],
  ] as const)('sorts by %s', (sort, expected) => {
    expect(sortFavoriteCollections(COLLECTIONS, sort).map((c) => c.name)).toEqual(expected)
  })
})
