import { createContext, useContext } from 'react'

export interface SearchPaletteContextValue {
  openSearch: () => void
}

// Outside SearchPaletteProvider (a component rendered alone in a test) opening
// does nothing; inside the signed-in layout, the provider is always there.
export const SearchPaletteContext = createContext<SearchPaletteContextValue>({
  openSearch: () => {},
})

/** Open the search palette from anywhere in the signed-in layout. */
export function useSearchPalette(): SearchPaletteContextValue {
  return useContext(SearchPaletteContext)
}
