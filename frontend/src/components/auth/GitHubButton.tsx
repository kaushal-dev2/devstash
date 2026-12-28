// Adapted from DevStash by Brad Traversy, MIT License.
import type { FormEvent } from 'react'
import { useSearchParams } from 'react-router'

import { getCookie } from '@/api/client'
import { GitHubMark } from '@/components/auth/GitHubMark'
import { Button } from '@/components/ui/button'
import { useGitHubAvailable } from '@/hooks/useAuth'
import { safeNextPath } from '@/lib/safeNext'

export const GITHUB_REDIRECT_URL = '/_allauth/browser/v1/auth/provider/redirect'

// The CSRF cookie is read as the form is sent, so the token is never stale.
function addCsrfToken(event: FormEvent<HTMLFormElement>): void {
  const field = event.currentTarget.elements.namedItem('csrfmiddlewaretoken')
  if (field instanceof HTMLInputElement) field.value = getCookie('csrftoken') ?? ''
}

/**
 * "Or continue with GitHub". A real form post, not fetch: the browser has to
 * leave for GitHub, and allauth reads form fields here, not JSON. GitHub sends
 * the browser back to /auth/callback, with ?next= kept.
 */
export function GitHubButton() {
  const available = useGitHubAvailable()
  const [searchParams] = useSearchParams()
  if (!available) return null

  const next = safeNextPath(searchParams.get('next'))
  const callbackUrl = `/auth/callback?${new URLSearchParams({ next })}`
  return (
    <div className="space-y-4">
      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <span className="w-full border-t" />
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="bg-card px-2 text-muted-foreground">Or continue with</span>
        </div>
      </div>
      <form method="post" action={GITHUB_REDIRECT_URL} onSubmit={addCsrfToken}>
        <input type="hidden" name="provider" value="github" />
        <input type="hidden" name="process" value="login" />
        <input type="hidden" name="callback_url" value={callbackUrl} />
        <input type="hidden" name="csrfmiddlewaretoken" defaultValue="" />
        <Button variant="outline" className="w-full" type="submit">
          <GitHubMark className="mr-2 size-4" />
          GitHub
        </Button>
      </form>
    </div>
  )
}
