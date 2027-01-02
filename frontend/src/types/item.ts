import type { ItemTypeSummary } from '@/types/itemType'

// An item as lists show it: the dashboard now, item lists from step 18.
export interface ItemSummary {
  id: string
  title: string
  description: string
  /** Text content; empty for links and files. */
  content: string
  /** Address for links; empty for other types. */
  url: string
  is_favorite: boolean
  is_pinned: boolean
  item_type: ItemTypeSummary
  /** Tag names. */
  tags: string[]
  /** ISO 8601, UTC. */
  updated_at: string
  /** Uploads only: the cleaned original name; empty for other types. */
  file_name: string
  /** Uploads only: bytes; null for other types. */
  file_size: number | null
  /** Uploads only: when it is deleted (ISO 8601, UTC); null for other types. */
  expires_at: string | null
}

/** GET /api/items/?type=: one page of a type's items, pinned first. */
export interface PaginatedItems {
  count: number
  total_pages: number
  /** Absolute URLs from DRF; the page uses `page` and `total_pages` instead. */
  next: string | null
  previous: string | null
  results: ItemSummary[]
}

/** GET /api/items/{id}/: one item in full, as the drawer shows it. */
export interface ItemDetail extends ItemSummary {
  content_type: 'TEXT' | 'FILE' | 'URL'
  /** For syntax highlighting; may be empty. */
  language: string
  /** The user's collections this item is in. */
  collections: { id: string; name: string }[]
  /** ISO 8601, UTC. */
  created_at: string
}

/** POST /api/items/: a new item. Fields the type doesn't use may be empty. */
export interface ItemCreateInput {
  /** A type's name, e.g. "snippet". */
  type: string
  title: string
  description: string
  content: string
  url: string
  language: string
  /** Tag names as typed; the server trims, lowercases and deduplicates them. */
  tags: string[]
  /** Ids of the user's own collections to put the item in. */
  collection_ids: string[]
}

/** The types that hold an uploaded file. */
export type UploadType = 'file' | 'image'

/** POST /api/uploads/, sent as multipart: a new file or image item. */
export interface UploadInput {
  type: UploadType
  file: File
  /** Empty: the server uses the file's name. */
  title: string
  description: string
}

/** The answer to an upload: the new item, plus the type found from its bytes. */
export interface UploadResult extends ItemDetail {
  /** For example "image/png". */
  file_content_type: string
}

/** PATCH /api/items/{id}/: only the fields being changed. The type can't change;
 * `tags` and `collection_ids`, when sent, replace the item's tags or collections. */
export type ItemUpdateInput = Partial<Omit<ItemCreateInput, 'type'>>
