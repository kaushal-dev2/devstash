// An item type with the signed-in user's item count (GET /api/item-types/, step 9).
export interface ItemType {
  id: number
  name: string
  icon: string
  color: string
  is_system: boolean
  count: number
}

// The part of a type that items and collections carry with them.
export type ItemTypeSummary = Pick<ItemType, 'name' | 'icon' | 'color'>
