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

import type { UploadType } from '@/types/item'
import type { ItemType } from '@/types/itemType'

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

/** "snippet" → "Snippet", as buttons and the New Item dialog name one. */
export function typeLabel(name: string): string {
  return `${name.charAt(0).toUpperCase()}${name.slice(1)}`
}

/** "snippet" → "Snippets", as the sidebar and the list page title it. */
export function typePluralLabel(name: string): string {
  return `${typeLabel(name)}s`
}

/** The type an /items/:type word names: its name plus "s" ("snippets"). */
export function typeFromRoute(word: string, types: ItemType[]): ItemType | undefined {
  return types.find((type) => `${type.name}s` === word)
}

/** The types the New Item dialog offers. */
export const CREATABLE_TYPES = ['snippet', 'prompt', 'command', 'note', 'file', 'image', 'link'] as const

/** Whether a type's items are uploaded files, rather than text or a URL. */
export function isUploadType(name: string): name is UploadType {
  return name === 'file' || name === 'image'
}

/** Which fields a type's form shows. */
export function typeFields(name: string): { content: boolean; language: boolean; url: boolean } {
  return {
    content: name !== 'link' && !isUploadType(name),
    language: name === 'snippet' || name === 'command',
    url: name === 'link',
  }
}

/** "snippets" → "snippet" when that type can be created here; otherwise undefined. */
export function creatableTypeFromRoute(word: string | undefined): string | undefined {
  return CREATABLE_TYPES.find((name) => `${name}s` === word)
}
