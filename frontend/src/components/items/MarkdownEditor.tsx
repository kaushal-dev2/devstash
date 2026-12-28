// Adapted from DevStash by Brad Traversy, MIT License.
import { useLayoutEffect, useRef, useState } from 'react'

import { EditorHeader } from '@/components/items/EditorHeader'
import { LazyMarkdownView } from '@/components/items/LazyMarkdownView'

const TABS = [
  { id: 'write', label: 'Write' },
  { id: 'preview', label: 'Preview' },
] as const
const MIN_HEIGHT = 200
const MAX_HEIGHT = 400

interface MarkdownEditorProps {
  value: string
  onChange: (value: string) => void
  disabled?: boolean
  ariaLabel?: string
}

/** A note's or prompt's content: Markdown written in a plain textarea, with a
 * Preview tab showing it formatted. */
export function MarkdownEditor({ value, onChange, disabled = false, ariaLabel = 'Content' }: MarkdownEditorProps) {
  const [tab, setTab] = useState<string>('write')
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  // Grow with the text between 200 and 400 pixels: measure, then set the height.
  useLayoutEffect(() => {
    const textarea = textareaRef.current
    if (!textarea) return
    textarea.style.height = 'auto'
    textarea.style.height = `${Math.min(Math.max(textarea.scrollHeight, MIN_HEIGHT), MAX_HEIGHT)}px`
  }, [value, tab])

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-[#1e1e1e]">
      <EditorHeader label="Markdown" copyText={value} tabs={TABS} activeTab={tab} onTabChange={setTab} />
      {tab === 'write' ? (
        <textarea
          ref={textareaRef}
          aria-label={ariaLabel}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          disabled={disabled}
          placeholder="Write in Markdown…"
          className="editor-scrollbar block w-full resize-none overflow-y-auto bg-transparent p-4 font-mono text-sm placeholder:text-muted-foreground/50 focus:outline-none"
        />
      ) : (
        <div className="editor-scrollbar max-h-[400px] min-h-[200px] overflow-y-auto p-4" role="tabpanel">
          {value.trim() ? (
            <LazyMarkdownView content={value} />
          ) : (
            <p className="text-sm text-muted-foreground/70 italic">Nothing to preview</p>
          )}
        </div>
      )}
    </div>
  )
}
