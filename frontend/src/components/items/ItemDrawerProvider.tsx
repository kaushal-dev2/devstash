// Adapted from DevStash by Brad Traversy, MIT License.
import { type ReactNode, useCallback, useMemo, useRef, useState } from 'react'

import { ItemDrawer } from '@/components/items/ItemDrawer'
import { ItemDrawerContext } from '@/hooks/useItemDrawer'

interface ItemDrawerProviderProps {
  children: ReactNode
}

// Holds only the open item's id; the item itself comes from useItem (TanStack Query).
export function ItemDrawerProvider({ children }: ItemDrawerProviderProps) {
  const [openItemId, setOpenItemId] = useState<string | null>(null)
  // Radix gives focus back to a dialog's own trigger, and cards open this drawer
  // from outside it, so remember what had focus (the card) and return it on close.
  const openerRef = useRef<HTMLElement | null>(null)
  const openItem = useCallback((id: string) => {
    openerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    setOpenItemId(id)
  }, [])
  const closeItem = useCallback(() => setOpenItemId(null), [])
  const returnFocus = useCallback(() => openerRef.current?.focus(), [])
  const value = useMemo(() => ({ openItemId, openItem, closeItem }), [openItemId, openItem, closeItem])

  return (
    <ItemDrawerContext.Provider value={value}>
      {children}
      <ItemDrawer itemId={openItemId} onClose={closeItem} onClosed={returnFocus} />
    </ItemDrawerContext.Provider>
  )
}
