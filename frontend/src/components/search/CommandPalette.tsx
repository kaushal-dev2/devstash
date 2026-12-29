// Adapted from DevStash by Brad Traversy, MIT License.
import { FolderOpen } from 'lucide-react'
import { createElement, type ReactNode, useState } from 'react'
import { useNavigate } from 'react-router'

import {
  Command,
  CommandDialog,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from '@/components/ui/command'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { useItemDrawer } from '@/hooks/useItemDrawer'
import { SEARCH_MIN_LENGTH, useSearch } from '@/hooks/useSearch'
import { getItemTypeIcon } from '@/lib/itemTypes'
import type { SearchCollection, SearchItem, SearchResults } from '@/types/search'

const DEBOUNCE_MS = 200

interface CommandPaletteProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

/** The Ctrl+K dialog: searches on the server as you type, then opens an item
 * in the drawer or a collection's page. */
export function CommandPalette({ open, onOpenChange }: CommandPaletteProps) {
  const [query, setQuery] = useState('')
  const search = useSearch(useDebouncedValue(query, DEBOUNCE_MS))
  const { openItem } = useItemDrawer()
  const navigate = useNavigate()

  function chooseItem(id: string) {
    onOpenChange(false)
    openItem(id)
  }

  function chooseCollection(id: string) {
    onOpenChange(false)
    void navigate(`/collections/${id}`)
  }

  let body: ReactNode
  if (query.trim().length < SEARCH_MIN_LENGTH) {
    body = <Message>Type at least {SEARCH_MIN_LENGTH} characters</Message>
  } else if (search.isError) {
    body = <Message>Search failed. Try again.</Message>
  } else if (!search.data) {
    body = <Message>Searching…</Message>
  } else {
    body = (
      <Results
        results={search.data}
        onItem={chooseItem}
        onCollection={chooseCollection}
      />
    )
  }

  return (
    <CommandDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Search"
      description="Search items and collections"
    >
      {/* The server already filtered and ordered the results. */}
      <Command shouldFilter={false}>
        <CommandInput
          value={query}
          onValueChange={setQuery}
          placeholder="Search items and collections…"
        />
        <CommandList>{body}</CommandList>
      </Command>
    </CommandDialog>
  )
}

function Message({ children }: { children: ReactNode }) {
  return (
    <p role="status" className="py-6 text-center text-sm text-muted-foreground">
      {children}
    </p>
  )
}

interface ResultsProps {
  results: SearchResults
  onItem: (id: string) => void
  onCollection: (id: string) => void
}

function Results({ results, onItem, onCollection }: ResultsProps) {
  const { items, collections } = results
  if (items.length === 0 && collections.length === 0) {
    return <Message>No results found.</Message>
  }
  return (
    <>
      {items.length > 0 && (
        <CommandGroup heading="Items">
          {items.map((item) => (
            <ItemResult key={item.id} item={item} onSelect={() => onItem(item.id)} />
          ))}
        </CommandGroup>
      )}
      {items.length > 0 && collections.length > 0 && <CommandSeparator />}
      {collections.length > 0 && (
        <CommandGroup heading="Collections">
          {collections.map((collection) => (
            <CollectionResult
              key={collection.id}
              collection={collection}
              onSelect={() => onCollection(collection.id)}
            />
          ))}
        </CommandGroup>
      )}
    </>
  )
}

interface ItemResultProps {
  item: SearchItem
  onSelect: () => void
}

function ItemResult({ item, onSelect }: ItemResultProps) {
  const color = item.item_type.color
  return (
    <CommandItem value={`item-${item.id}`} onSelect={onSelect} className="cursor-pointer">
      <span
        className="flex size-6 shrink-0 items-center justify-center rounded"
        style={{ backgroundColor: `${color}20` }}
      >
        {createElement(getItemTypeIcon(item.item_type.icon), {
          className: 'size-4',
          style: { color },
          'aria-hidden': true,
        })}
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate">{item.title}</span>
        {item.preview && (
          <span className="truncate text-xs text-muted-foreground">{item.preview}</span>
        )}
      </span>
      <span className="ml-auto shrink-0 text-xs text-muted-foreground capitalize">
        {item.item_type.name}
      </span>
    </CommandItem>
  )
}

interface CollectionResultProps {
  collection: SearchCollection
  onSelect: () => void
}

function CollectionResult({ collection, onSelect }: CollectionResultProps) {
  const count = collection.item_count
  return (
    <CommandItem
      value={`collection-${collection.id}`}
      onSelect={onSelect}
      className="cursor-pointer"
    >
      <FolderOpen className="size-4 text-muted-foreground" aria-hidden="true" />
      <span className="min-w-0 flex-1 truncate">{collection.name}</span>
      <span className="ml-auto shrink-0 text-xs text-muted-foreground">
        {count} {count === 1 ? 'item' : 'items'}
      </span>
    </CommandItem>
  )
}
