import { createContext, useContext } from 'react'

export interface NewItemDialogContextValue {
  /** Open the dialog on a type ("snippet"), or on Snippet when none is given. */
  openNewItem: (type?: string) => void
}

// Outside NewItemDialogProvider (a component rendered alone in a test) opening
// does nothing; inside the signed-in layout, the provider is always there.
export const NewItemDialogContext = createContext<NewItemDialogContextValue>({
  openNewItem: () => {},
})

/** Open the New Item dialog from anywhere in the signed-in layout. */
export function useNewItemDialog(): NewItemDialogContextValue {
  return useContext(NewItemDialogContext)
}
