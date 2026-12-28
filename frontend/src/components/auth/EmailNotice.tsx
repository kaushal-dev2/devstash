import { useGitHubAvailable } from '@/hooks/useAuth'

// Emails go to the server log (the console email backend), never to an inbox.
// GitHub is offered only when the server has its keys, so the hint follows it.
export function EmailNotice() {
  const github = useGitHubAvailable()
  return (
    <p className="text-center text-xs text-muted-foreground">
      Emails aren&apos;t delivered in this demo.{' '}
      {github ? 'Use Sign in with GitHub.' : "They're printed to the server log."}
    </p>
  )
}
