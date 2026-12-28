// An item type with the signed-in user's item count (GET /api/item-types/, step 9).
export interface ItemType {
  id: number
  name: string
  icon: string
  color: string
  is_system: boolean
  count: number
}
