import { useSearchParams } from 'react-router'

/** The other auth page's link, keeping ?next= so the redirect survives. */
export function useAuthLink(path: '/sign-in' | '/register'): string {
  const [searchParams] = useSearchParams()
  const next = searchParams.get('next')
  return next ? `${path}?${new URLSearchParams({ next })}` : path
}
