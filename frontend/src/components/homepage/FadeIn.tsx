// Adapted from DevStash by Brad Traversy, MIT License.
import { type ReactNode, useEffect, useRef, useState } from 'react'

import { useReducedMotion } from '@/hooks/useReducedMotion'
import { cn } from '@/lib/utils'

interface FadeInProps {
  className?: string
  children: ReactNode
}

/**
 * Fades its children in when they're scrolled to. They're visible from the
 * start with reduced motion, or in a browser that can't tell what's on screen.
 */
export function FadeIn({ className, children }: FadeInProps) {
  const ref = useRef<HTMLDivElement>(null)
  const [reached, setReached] = useState(false)
  const reducedMotion = useReducedMotion()
  const fades = !reducedMotion && 'IntersectionObserver' in window

  useEffect(() => {
    const element = ref.current
    if (!element || !fades) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return
        setReached(true)
        observer.disconnect()
      },
      { threshold: 0.1 },
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [fades])

  return (
    <div
      ref={ref}
      className={cn(
        fades && 'transition duration-700 ease-out',
        fades && !reached && 'translate-y-6 opacity-0',
        className,
      )}
    >
      {children}
    </div>
  )
}
