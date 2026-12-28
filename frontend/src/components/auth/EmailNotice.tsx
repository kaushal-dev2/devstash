// Emails go to the server log (the console email backend), never to an inbox.
// TODO(14): add "Use Sign in with GitHub."
export function EmailNotice() {
  return (
    <p className="text-center text-xs text-muted-foreground">
      Emails aren&apos;t delivered in this demo. They&apos;re printed to the server log.
    </p>
  )
}
