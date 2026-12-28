export const DEFAULT_AFTER_SIGN_IN = '/dashboard'

/**
 * Where to go after signing in. Only paths inside this site are allowed, so a
 * link like /sign-in?next=https://evil.example can't send people elsewhere.
 * `//evil.example` and `/\evil.example` are other sites to a browser.
 */
export function safeNextPath(next: string | null | undefined): string {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.includes('\\')) {
    return DEFAULT_AFTER_SIGN_IN
  }
  return next
}
