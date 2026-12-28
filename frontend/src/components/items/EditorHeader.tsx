// Adapted from DevStash by Brad Traversy, MIT License.
import { Check, Copy } from 'lucide-react'

import { useCopy } from '@/hooks/useCopy'
import { cn } from '@/lib/utils'

export interface EditorTab {
  id: string
  label: string
}

interface EditorHeaderProps {
  label: string
  copyText: string
  /** Tabs replace the window dots, as in the Markdown editor's Write and Preview. */
  tabs?: readonly EditorTab[]
  activeTab?: string
  onTabChange?: (id: string) => void
}

/** The bar above the code and Markdown editors: dots or tabs, a label, Copy. */
export function EditorHeader({ label, copyText, tabs, activeTab, onTabChange }: EditorHeaderProps) {
  const { copied, copy } = useCopy()
  return (
    <div className="flex items-center justify-between border-b border-border bg-[#2d2d2d] px-4 py-2">
      {tabs ? (
        <div className="flex items-center gap-1" role="tablist">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => onTabChange?.(tab.id)}
              className={cn(
                'rounded px-3 py-1 text-sm font-medium transition-colors',
                activeTab === tab.id
                  ? 'bg-[#1e1e1e] text-foreground'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      ) : (
        <div className="flex items-center gap-1.5" aria-hidden="true">
          <span className="size-3 rounded-full bg-[#ff5f57]" />
          <span className="size-3 rounded-full bg-[#febc2e]" />
          <span className="size-3 rounded-full bg-[#28c840]" />
        </div>
      )}
      <div className="flex items-center gap-3">
        <span className="text-xs tracking-wide text-muted-foreground uppercase">{label}</span>
        <button
          type="button"
          onClick={() => copy(copyText)}
          className="flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
          aria-label={`Copy ${label}`}
        >
          {copied ? (
            <Check className="size-3.5 text-green-500" aria-hidden="true" />
          ) : (
            <Copy className="size-3.5" aria-hidden="true" />
          )}
          <span className={cn(copied && 'text-green-500')}>{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
    </div>
  )
}
