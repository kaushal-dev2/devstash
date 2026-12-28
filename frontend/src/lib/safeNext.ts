export const DEFAULT_AFTER_SIGN_IN = '/dashboard'

// Tabs, line breaks and other control characters. Browsers drop some of them
// from URLs, so "/<tab>/evil.example" would become "//evil.example".
// eslint-disable-next-line no-control-regex -- matching them is the point
const CONTROL_CHARACTERS = /[\u0000-\u001f\u007f]/

/**
 * Where to go after signing in. Only paths inside this site are allowed, so a
 * link like /sign-in?next=https://evil.example can't send people elsewhere.
 * `//evil.example` and `/\evil.example` are other sites to a browser.
 */
export function safeNextPath(next: string | null | undefined): string {
  if (
    !next ||
    !next.startsWith('/') ||
    next.startsWith('//') ||
    next.includes('\\') ||
    CONTROL_CHARACTERS.test(next)
  ) {
    return DEFAULT_AFTER_SIGN_IN
  }
  return next
}
