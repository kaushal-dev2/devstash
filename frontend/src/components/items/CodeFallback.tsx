import { codeEditorHeight } from '@/lib/editorSize'

interface CodeFallbackProps {
  value: string
  onChange?: (value: string) => void
  readOnly: boolean
  ariaLabel: string
}

/** The content as plain text while Monaco loads, or for good if it can't load
 * (offline, CDN blocked). An editable textarea keeps the form usable either way. */
export function CodeFallback({ value, onChange, readOnly, ariaLabel }: CodeFallbackProps) {
  const style = { height: codeEditorHeight(value) }
  if (readOnly) {
    return (
      <pre className="editor-scrollbar overflow-auto p-4 font-mono text-sm" style={style}>
        <code>{value}</code>
      </pre>
    )
  }
  return (
    <textarea
      aria-label={ariaLabel}
      value={value}
      onChange={(event) => onChange?.(event.target.value)}
      spellCheck={false}
      className="editor-scrollbar block w-full resize-none bg-transparent p-4 font-mono text-sm focus:outline-none"
      style={style}
    />
  )
}
