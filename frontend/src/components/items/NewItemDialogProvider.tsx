import { type ReactNode, useCallback, useMemo, useState } from 'react'

import { NewItemDialog } from '@/components/items/NewItemDialog'
import { NewItemDialogContext } from '@/hooks/useNewItemDialog'

interface NewItemDialogProviderProps {
  children: ReactNode
}

const DEFAULT_TYPE = 'snippet'

export function NewItemDialogProvider({ children }: NewItemDialogProviderProps) {
  // `opened` counts openings: the form is keyed by it, so each opening starts empty.
  const [state, setState] = useState({ open: false, type: DEFAULT_TYPE, opened: 0 })
  const openNewItem = useCallback(
    (type?: string) =>
      setState((current) => ({ open: true, type: type ?? DEFAULT_TYPE, opened: current.opened + 1 })),
    [],
  )
  const close = useCallback(() => setState((current) => ({ ...current, open: false })), [])
  const value = useMemo(() => ({ openNewItem }), [openNewItem])

  return (
    <NewItemDialogContext.Provider value={value}>
      {children}
      <NewItemDialog key={state.opened} open={state.open} defaultType={state.type} onClose={close} />
    </NewItemDialogContext.Provider>
  )
}
