import { useEffect, useRef, useState } from 'react'

const COPIED_MS = 2000

/** Copy text to the clipboard; `copied` stays true for 2 seconds after. */
export function useCopy() {
  const [copied, setCopied] = useState(false)
  const timerRef = useRef<number | undefined>(undefined)

  // Stop the "copied" timer if the component leaves the page first.
  useEffect(() => () => window.clearTimeout(timerRef.current), [])

  async function copy(text: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      // Copying can fail (no permission, insecure page). Nothing changes on screen.
      return
    }
    setCopied(true)
    window.clearTimeout(timerRef.current)
    timerRef.current = window.setTimeout(() => setCopied(false), COPIED_MS)
  }

  return { copied, copy }
}
