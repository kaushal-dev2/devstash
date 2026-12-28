// Adapted from DevStash by Brad Traversy, MIT License.
import {
  Code,
  File,
  Image,
  Link,
  type LucideIcon,
  Sparkles,
  StickyNote,
  Terminal,
} from 'lucide-react'

/** Maps an item type's `icon` name from the API to its lucide icon. */
export const ITEM_TYPE_ICONS: Record<string, LucideIcon> = {
  Code,
  Sparkles,
  Terminal,
  StickyNote,
  File,
  Image,
  Link,
}

/** The icon for a type, or the Code icon for an unknown name. */
export function getItemTypeIcon(iconName: string): LucideIcon {
  return ITEM_TYPE_ICONS[iconName] ?? Code
}
