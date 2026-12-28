import { lazy, Suspense } from 'react'

import { CodeFallback } from '@/components/items/CodeFallback'
import { EditorHeader } from '@/components/items/EditorHeader'
import { languageLabel } from '@/lib/languages'

// Monaco's wrapper loads in its own chunk, only when a code item is shown.
const MonacoEditor = lazy(() => import('@/components/items/MonacoEditor'))

interface CodeEditorProps {
  value: string
  onChange?: (value: string) => void
  language: string
  readOnly?: boolean
  ariaLabel?: string
}

/** A snippet's or command's code: editable in forms, read-only in the drawer. */
export function CodeEditor({ value, onChange, language, readOnly = false, ariaLabel = 'Content' }: CodeEditorProps) {
  const fallback = <CodeFallback value={value} onChange={onChange} readOnly={readOnly} ariaLabel={ariaLabel} />
  return (
    <div className="overflow-hidden rounded-lg border border-border bg-[#1e1e1e]">
      <EditorHeader label={languageLabel(language)} copyText={value} />
      <Suspense fallback={fallback}>
        <MonacoEditor value={value} onChange={onChange} language={language} readOnly={readOnly} ariaLabel={ariaLabel} />
      </Suspense>
    </div>
  )
}
