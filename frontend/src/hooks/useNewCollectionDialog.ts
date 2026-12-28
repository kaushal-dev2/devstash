import { createContext, useContext } from 'react'

export interface NewCollectionDialogContextValue {
  openNewCollection: () => void
}

// Outside the provider (a component rendered alone in a test) opening does nothing.
export const NewCollectionDialogContext = createContext<NewCollectionDialogContextValue>({
  openNewCollection: () => {},
})

/** Open the New Collection dialog from anywhere in the signed-in layout. */
export function useNewCollectionDialog(): NewCollectionDialogContextValue {
  return useContext(NewCollectionDialogContext)
}
