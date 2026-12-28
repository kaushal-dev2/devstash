import { createContext, useContext } from 'react'

export interface ItemDrawerContextValue {
  /** The open item's id, or null when the drawer is closed. */
  openItemId: string | null
  openItem: (id: string) => void
  closeItem: () => void
}

// Outside ItemDrawerProvider (a card rendered alone in a test) opening does
// nothing; inside the signed-in layout, the provider is always there.
export const ItemDrawerContext = createContext<ItemDrawerContextValue>({
  openItemId: null,
  openItem: () => {},
  closeItem: () => {},
})

/** Open and close the item drawer from anywhere in the signed-in layout. */
export function useItemDrawer(): ItemDrawerContextValue {
  return useContext(ItemDrawerContext)
}
