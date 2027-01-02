import { File as FileIcon, FileCode, FileText } from 'lucide-react'
import { describe, expect, it } from 'vitest'

import { ApiError } from '@/api/client'
import { checkFiles, downloadUrl, fileIcon, formatFileSize, MAX_UPLOAD_BYTES, toUploadErrors } from '@/lib/uploads'

function fileOf(name: string, size = 10): File {
  const file = new File(['x'], name)
  Object.defineProperty(file, 'size', { value: size })
  return file
}

describe('checkFiles', () => {
  it('accepts an allowed extension in any case, up to exactly 3 MB', () => {
    expect(checkFiles('image', [fileOf('Shot.PNG')])).toBeNull()
    expect(checkFiles('file', [fileOf('notes.md', MAX_UPLOAD_BYTES)])).toBeNull()
  })

  it('refuses a file over 3 MB', () => {
    expect(checkFiles('file', [fileOf('big.pdf', MAX_UPLOAD_BYTES + 1)])).toBe('Files can be at most 3 MB.')
  })

  it("refuses an extension the type doesn't allow", () => {
    expect(checkFiles('image', [fileOf('notes.pdf')])).toBe('Choose a PNG, JPEG, GIF or WebP file.')
    expect(checkFiles('file', [fileOf('photo.png')])).toMatch(/^Choose a PDF/)
    expect(checkFiles('file', [fileOf('pdf')])).toMatch(/^Choose a PDF/)
  })

  it('asks for exactly one file', () => {
    expect(checkFiles('image', [])).toBe('Choose an image.')
    expect(checkFiles('file', [])).toBe('Choose a file.')
    expect(checkFiles('file', [fileOf('a.txt'), fileOf('b.txt')])).toBe('Upload one file at a time.')
  })
})

describe('formatFileSize', () => {
  it('picks bytes, KB or MB', () => {
    expect(formatFileSize(512)).toBe('512 B')
    expect(formatFileSize(24 * 1024)).toBe('24 KB')
    expect(formatFileSize(1.5 * 1024 * 1024)).toBe('1.5 MB')
  })

  it('never shows 1024 KB', () => {
    expect(formatFileSize(1024 * 1024 - 1)).toBe('1.0 MB')
  })
})

describe('fileIcon', () => {
  it('goes by the extension, in any case', () => {
    expect(fileIcon('Notes.PDF')).toBe(FileText)
    expect(fileIcon('package.lock.json')).toBe(FileCode)
  })

  it('falls back to a plain file', () => {
    expect(fileIcon('README')).toBe(FileIcon)
  })
})

describe('downloadUrl', () => {
  it("points at the item's download", () => {
    expect(downloadUrl('abc')).toBe('/api/items/abc/download/')
  })
})

describe('toUploadErrors', () => {
  it('names the hourly limit for a 429', () => {
    expect(toUploadErrors(new ApiError('x', { status: 429 })).general).toMatch(/hourly upload limit/)
  })

  it('leaves other errors to toFormErrors', () => {
    const error = new ApiError('x', { status: 403, code: 'storage_full', detail: 'Uploads are paused.' })

    expect(toUploadErrors(error).general).toBe('Uploads are paused.')
  })
})
