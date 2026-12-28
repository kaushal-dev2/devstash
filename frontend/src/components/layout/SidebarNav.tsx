// Adapted from DevStash by Brad Traversy, MIT License.
import { ChevronDown, ChevronRight, Star } from 'lucide-react'
import { useState } from 'react'
import { NavLink } from 'react-router'

import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { getItemTypeIcon } from '@/lib/itemTypes'
import { cn } from '@/lib/utils'
import type { SidebarCollection, SidebarCollections } from '@/types/collection'
import type { ItemType } from '@/types/itemType'

const PRO_TYPES = new Set(['file', 'image'])
const FALLBACK_DOT_COLOR = '#6b7280'

// `extra` comes before the active classes, so the active colours win.
function linkClassName(isActive: boolean, extra?: string): string {
  return cn(
    'flex items-center gap-2 rounded-md px-2 py-2 text-sm transition-colors hover:bg-accent',
    extra,
    isActive && 'bg-accent font-medium text-accent-foreground',
  )
}

/** "snippet" → "Snippets" */
function typeLabel(name: string): string {
  return `${name.charAt(0).toUpperCase()}${name.slice(1)}s`
}

interface SidebarNavProps {
  itemTypes: ItemType[]
  collections: SidebarCollections
  /** Icons only, as in the collapsed desktop sidebar. */
  collapsed?: boolean
  /** Called when any link is clicked, so the mobile drawer can close. */
  onLinkClick?: () => void
}

// The navigation list shared by the desktop sidebar and the mobile drawer.
export function SidebarNav({
  itemTypes,
  collections,
  collapsed = false,
  onLinkClick,
}: SidebarNavProps) {
  return (
    <nav aria-label="Sidebar">
      <TypeLinks itemTypes={itemTypes} collapsed={collapsed} onLinkClick={onLinkClick} />
      {!collapsed && (
        <>
          <Separator className="my-4" />
          <CollectionsSection collections={collections} onLinkClick={onLinkClick} />
        </>
      )}
    </nav>
  )
}

interface TypeLinksProps {
  itemTypes: ItemType[]
  collapsed: boolean
  onLinkClick?: () => void
}

function TypeLinks({ itemTypes, collapsed, onLinkClick }: TypeLinksProps) {
  return (
    <div className="space-y-1">
      {!collapsed && (
        <h3 className="mb-2 px-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
          Types
        </h3>
      )}
      {itemTypes.map((type) => {
        const Icon = getItemTypeIcon(type.icon)
        const label = typeLabel(type.name)
        return (
          <NavLink
            key={type.id}
            to={`/items/${type.name}s`}
            onClick={onLinkClick}
            title={collapsed ? label : undefined}
            className={({ isActive }) =>
              linkClassName(isActive, cn('gap-3', collapsed && 'justify-center'))
            }
          >
            <Icon className="size-4 shrink-0" style={{ color: type.color }} aria-hidden="true" />
            <span className={cn(collapsed && 'sr-only')}>{label}</span>
            {!collapsed && PRO_TYPES.has(type.name) && (
              <Badge variant="secondary" className="h-4 px-1 text-[10px] font-medium">
                PRO
              </Badge>
            )}
            {!collapsed && (
              <span className="ml-auto text-xs text-muted-foreground">{type.count}</span>
            )}
          </NavLink>
        )
      })}
    </div>
  )
}

interface CollectionsSectionProps {
  collections: SidebarCollections
  onLinkClick?: () => void
}

function CollectionsSection({ collections, onLinkClick }: CollectionsSectionProps) {
  const [expanded, setExpanded] = useState(true)
  const Chevron = expanded ? ChevronDown : ChevronRight

  return (
    <div className="space-y-1">
      <button
        type="button"
        onClick={() => setExpanded(!expanded)}
        aria-expanded={expanded}
        className="flex w-full items-center gap-2 px-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase hover:text-foreground"
      >
        <Chevron className="size-3" aria-hidden="true" />
        Collections
      </button>

      {expanded && (
        <div className="mt-2 space-y-1">
          <CollectionGroup
            title="Favorites"
            collections={collections.favorites}
            favorite
            onLinkClick={onLinkClick}
          />
          <CollectionGroup
            title="Recent"
            collections={collections.recents}
            onLinkClick={onLinkClick}
          />
          <NavLink
            to="/collections"
            end
            onClick={onLinkClick}
            className={({ isActive }) =>
              linkClassName(isActive, 'mt-2 text-muted-foreground hover:text-foreground')
            }
          >
            View all collections
          </NavLink>
        </div>
      )}
    </div>
  )
}

interface CollectionGroupProps {
  title: string
  collections: SidebarCollection[]
  favorite?: boolean
  onLinkClick?: () => void
}

function CollectionGroup({
  title,
  collections,
  favorite = false,
  onLinkClick,
}: CollectionGroupProps) {
  if (collections.length === 0) return null

  return (
    <>
      <p className={cn('px-2 py-1 text-xs font-medium text-muted-foreground', !favorite && 'mt-3')}>
        {title}
      </p>
      {collections.map((collection) => (
        <NavLink
          key={collection.id}
          to={`/collections/${collection.id}`}
          onClick={onLinkClick}
          className={({ isActive }) => linkClassName(isActive)}
        >
          {favorite ? (
            <Star className="size-4 fill-yellow-500 text-yellow-500" aria-hidden="true" />
          ) : (
            <span
              aria-hidden="true"
              className="size-3 rounded-full"
              style={{ backgroundColor: collection.dominant_color ?? FALLBACK_DOT_COLOR }}
            />
          )}
          <span className="flex-1 truncate">{collection.name}</span>
          <span className="text-xs text-muted-foreground">{collection.item_count}</span>
        </NavLink>
      ))}
    </>
  )
}
