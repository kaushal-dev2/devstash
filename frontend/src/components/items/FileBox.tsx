// Adapted from DevStash by Brad Traversy, MIT License.
import { File as FileIcon, Image as ImageIcon, Upload, X } from 'lucide-react'
import { type DragEvent, useEffect, useRef, useState } from 'react'

import { Button } from '@/components/ui/button'
import { invalidProps } from '@/lib/formErrors'
import { acceptedExtensions, formatFileSize, FORMATS } from '@/lib/uploads'
import { cn } from '@/lib/utils'
import type { UploadType } from '@/types/item'

interface FileBoxProps {
  id: string
  type: UploadType
  file: File | null
  /** Everything picked or dropped; the form checks it. */
  onChoose: (files: File[]) => void
  onRemove: () => void
  errors?: string[]
  disabled: boolean
}

/** Picks one file by click, keyboard or drag and drop; the form sends it. Dropping
 * also works on a file already chosen, and replaces it. */
export function FileBox({ id, type, file, onChoose, onRemove, errors, disabled }: FileBoxProps) {
  const [dragging, setDragging] = useState(false)
  const boxRef = useRef<HTMLDivElement>(null)
  const shownFile = useRef(file)

  // Choosing or removing a file swaps the input for the Remove button or back. The
  // one that had focus is gone, so pass it on, or the keyboard starts over at the top.
  useEffect(() => {
    if (shownFile.current === file) return
    shownFile.current = file
    boxRef.current?.querySelector<HTMLElement>('input, button')?.focus()
  }, [file])

  function handleDragOver(event: DragEvent) {
    // Without this, the browser opens a dropped file instead of giving it to us.
    event.preventDefault()
    if (!disabled) setDragging(true)
  }

  function handleDragLeave(event: DragEvent<HTMLDivElement>) {
    // Moving onto a child also fires dragleave; only leaving the box counts.
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false)
  }

  function handleDrop(event: DragEvent) {
    event.preventDefault()
    setDragging(false)
    const files = Array.from(event.dataTransfer.files)
    if (!disabled && files.length > 0) onChoose(files)
  }

  return (
    <div
      ref={boxRef}
      data-testid="file-box"
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={cn(
        'rounded-lg border-2 border-dashed border-border transition-colors',
        !disabled && 'hover:border-muted-foreground/50',
        dragging && 'border-primary bg-primary/5',
      )}
    >
      {file ? (
        <ChosenFile
          type={type}
          file={file}
          onRemove={onRemove}
          errorId={errors?.length ? `${id}-error` : undefined}
          disabled={disabled}
        />
      ) : (
        // A real file input inside its label: clicking and the keyboard work natively.
        <label
          className={cn(
            'flex cursor-pointer flex-col items-center gap-2 rounded-lg p-6 text-center text-sm focus-within:ring-2 focus-within:ring-ring',
            disabled && 'cursor-not-allowed opacity-50',
          )}
        >
          <Upload className="size-6 text-muted-foreground" aria-hidden="true" />
          <span className="font-medium">
            Drop {type === 'image' ? 'an image' : 'a file'} here or click to choose
          </span>
          <span className="text-xs text-balance text-muted-foreground">{FORMATS[type]}, max 3 MB</span>
          <input
            id={id}
            type="file"
            accept={acceptedExtensions(type)}
            className="sr-only"
            disabled={disabled}
            onChange={(event) => {
              const files = Array.from(event.target.files ?? [])
              // Cleared, so picking the same file again still fires a change.
              event.target.value = ''
              if (files.length > 0) onChoose(files)
            }}
            {...invalidProps(id, errors)}
          />
        </label>
      )}
    </div>
  )
}

interface ChosenFileProps {
  type: UploadType
  file: File
  onRemove: () => void
  /** The message shown under the box, so a screen reader reads it with the button. */
  errorId?: string
  disabled: boolean
}

function ChosenFile({ type, file, onRemove, errorId, disabled }: ChosenFileProps) {
  const Icon = type === 'image' ? ImageIcon : FileIcon
  return (
    <div className="flex items-center gap-3 p-4">
      <Icon className="size-6 shrink-0 text-muted-foreground" aria-hidden="true" />
      <div className="min-w-0 flex-1 text-sm">
        <p className="truncate font-medium">{file.name}</p>
        <p className="text-xs text-muted-foreground">{formatFileSize(file.size)}</p>
      </div>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        onClick={onRemove}
        disabled={disabled}
        aria-label={`Remove ${file.name}`}
        aria-describedby={errorId}
      >
        <X className="size-4" aria-hidden="true" />
      </Button>
    </div>
  )
}
