import { type ReactNode, useCallback, useMemo, useState } from 'react'

import { NewCollectionDialog } from '@/components/collections/NewCollectionDialog'
import { NewCollectionDialogContext } from '@/hooks/useNewCollectionDialog'

interface NewCollectionDialogProviderProps {
  children: ReactNode
}

export function NewCollectionDialogProvider({ children }: NewCollectionDialogProviderProps) {
  // `opened` counts openings: the form is keyed by it, so each opening starts empty.
  const [state, setState] = useState({ open: false, opened: 0 })
  const openNewCollection = useCallback(
    () => setState((current) => ({ open: true, opened: current.opened + 1 })),
    [],
  )
  const close = useCallback(() => setState((current) => ({ ...current, open: false })), [])
  const value = useMemo(() => ({ openNewCollection }), [openNewCollection])

  return (
    <NewCollectionDialogContext.Provider value={value}>
      {children}
      <NewCollectionDialog key={state.opened} open={state.open} onClose={close} />
    </NewCollectionDialogContext.Provider>
  )
}
