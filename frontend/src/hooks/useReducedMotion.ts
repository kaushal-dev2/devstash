import { useSyncExternalStore } from 'react'

const QUERY = '(prefers-reduced-motion: reduce)'

// Optional calls: jsdom has no matchMedia. Without it, motion counts as allowed.
function subscribe(onChange: () => void): () => void {
  const list = window.matchMedia?.(QUERY)
  list?.addEventListener('change', onChange)
  return () => list?.removeEventListener('change', onChange)
}

function isReduced(): boolean {
  return window.matchMedia?.(QUERY).matches ?? false
}

/** Whether the system's "reduce motion" setting is on. Follows changes to it. */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(subscribe, isReduced)
}
