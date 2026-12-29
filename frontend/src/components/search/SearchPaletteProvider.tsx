import { type ReactNode, useCallback, useEffect, useMemo, useState } from 'react'

import { CommandPalette } from '@/components/search/CommandPalette'
import { SearchPaletteContext } from '@/hooks/useSearchPalette'

interface SearchPaletteProviderProps {
  children: ReactNode
}

/** Holds the search palette, opened by Ctrl+K (Cmd+K on a Mac) or `openSearch`. */
export function SearchPaletteProvider({ children }: SearchPaletteProviderProps) {
  const [open, setOpen] = useState(false)
  const [openings, setOpenings] = useState(0) // a new key empties the input

  const openSearch = useCallback(() => {
    setOpen((wasOpen) => {
      if (!wasOpen) setOpenings((count) => count + 1)
      return true
    })
  }, [])

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (!isSearchShortcut(event)) return
      // Monaco uses Ctrl+K to start its own two-key shortcuts.
      if (event.target instanceof Element && event.target.closest('.monaco-editor')) return
      event.preventDefault() // the browser's own Ctrl+K focuses its address bar
      openSearch()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [openSearch])

  const value = useMemo(() => ({ openSearch }), [openSearch])

  return (
    <SearchPaletteContext.Provider value={value}>
      {children}
      <CommandPalette key={openings} open={open} onOpenChange={setOpen} />
    </SearchPaletteContext.Provider>
  )
}

function isSearchShortcut(event: KeyboardEvent): boolean {
  return (
    (event.ctrlKey || event.metaKey) &&
    !event.altKey &&
    !event.shiftKey &&
    event.key.toLowerCase() === 'k'
  )
}
