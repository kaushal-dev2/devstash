// Adapted from DevStash by Brad Traversy, MIT License.
import Editor, { loader } from '@monaco-editor/react'

import { CodeFallback } from '@/components/items/CodeFallback'
import { codeEditorHeight } from '@/lib/editorSize'
import { monacoLanguage } from '@/lib/languages'

// Monaco comes from the CDN, not our bundle (spec decision 1). The version is the
// one @monaco-editor/loader 1.7.0 uses by default, pinned so it can't change.
loader.config({ paths: { vs: 'https://cdn.jsdelivr.net/npm/monaco-editor@0.55.1/min/vs' } })

export interface MonacoEditorProps {
  value: string
  onChange?: (value: string) => void
  language: string
  readOnly: boolean
  ariaLabel: string
}

/** Monaco with fixed settings (preferences come in S9). Loaded lazily by CodeEditor. */
export default function MonacoEditor({ value, onChange, language, readOnly, ariaLabel }: MonacoEditorProps) {
  return (
    <Editor
      height={codeEditorHeight(value)}
      language={monacoLanguage(language)}
      // An editable editor owns its text and only reports changes: feeding each
      // change back as `value` lets the wrapper overwrite keys typed in between
      // (context/fixes/monaco-lost-keystrokes-fix.md). Read-only follows `value`.
      defaultValue={value}
      value={readOnly ? value : undefined}
      onChange={(next) => onChange?.(next ?? '')}
      theme="vs-dark"
      loading={<CodeFallback value={value} onChange={onChange} readOnly={readOnly} ariaLabel={ariaLabel} />}
      options={{
        ariaLabel,
        readOnly,
        domReadOnly: readOnly,
        minimap: { enabled: false },
        scrollBeyondLastLine: false,
        fontSize: 14,
        tabSize: 2,
        wordWrap: 'on',
        padding: { top: 8, bottom: 8 },
        lineNumbersMinChars: 3,
        folding: false,
        renderLineHighlight: readOnly ? 'none' : 'line',
        contextmenu: !readOnly,
        overviewRulerLanes: 0,
        hideCursorInOverviewRuler: true,
        scrollbar: { verticalScrollbarSize: 10, horizontalScrollbarSize: 10, useShadows: false },
      }}
    />
  )
}
