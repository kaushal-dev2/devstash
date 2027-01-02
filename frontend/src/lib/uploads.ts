import { File as FileIcon, FileCode, FileSpreadsheet, FileText, type LucideIcon } from 'lucide-react'

import { ApiError } from '@/api/client'
import { toFormErrors, type FormErrors } from '@/lib/formErrors'
import type { UploadType } from '@/types/item'

const KB = 1024
const MB = 1024 * KB

/** The server's UPLOAD_MAX_BYTES. */
export const MAX_UPLOAD_BYTES = 3 * MB

// The server decides what a file really is from its bytes. These lists only save
// the user from sending something that will be refused.
const EXTENSIONS: Record<UploadType, readonly string[]> = {
  file: ['.pdf', '.txt', '.md', '.markdown', '.json', '.yaml', '.yml', '.csv'],
  image: ['.png', '.jpg', '.jpeg', '.gif', '.webp'],
}

/** The formats as people read them, for the hint and the error message. */
export const FORMATS: Record<UploadType, string> = {
  file: 'PDF, TXT, MD, JSON, YAML or CSV',
  image: 'PNG, JPEG, GIF or WebP',
}

/** For a file input's `accept`, so the picker shows only these files. */
export function acceptedExtensions(type: UploadType): string {
  return EXTENSIONS[type].join(',')
}

/** Why these files can't be uploaded, or null when they can: one file, an allowed
 * extension, at most 3 MB. */
export function checkFiles(type: UploadType, files: File[]): string | null {
  if (files.length === 0) return type === 'image' ? 'Choose an image.' : 'Choose a file.'
  if (files.length > 1) return 'Upload one file at a time.'
  const [file] = files
  const name = file.name.toLowerCase()
  if (!EXTENSIONS[type].some((extension) => name.endsWith(extension))) {
    return `Choose a ${FORMATS[type]} file.`
  }
  if (file.size > MAX_UPLOAD_BYTES) return 'Files can be at most 3 MB.'
  return null
}

const FILE_ICONS: Record<string, LucideIcon> = {
  pdf: FileText,
  txt: FileText,
  md: FileText,
  markdown: FileText,
  json: FileCode,
  yaml: FileCode,
  yml: FileCode,
  csv: FileSpreadsheet,
}

/** The icon for a file's format, by its extension. */
export function fileIcon(name: string): LucideIcon {
  return FILE_ICONS[name.split('.').at(-1)?.toLowerCase() ?? ''] ?? FileIcon
}

/** Where an upload's bytes are: an image's `src`, or a download link. */
export function downloadUrl(itemId: string): string {
  return `/api/items/${encodeURIComponent(itemId)}/download/`
}

/** Bytes as "512 B", "24 KB" or "1.4 MB". */
export function formatFileSize(bytes: number): string {
  if (bytes < KB) return `${bytes} B`
  const kilobytes = Math.round(bytes / KB)
  if (kilobytes < KB) return `${kilobytes} KB`
  return `${(bytes / MB).toFixed(1)} MB`
}

/** toFormErrors, except that the upload limit is hourly: its general "wait a
 * minute" would be wrong here. */
export function toUploadErrors(error: unknown): FormErrors {
  if (error instanceof ApiError && error.status === 429) {
    return { fields: {}, general: "You've reached the hourly upload limit. Try again later." }
  }
  return toFormErrors(error)
}
