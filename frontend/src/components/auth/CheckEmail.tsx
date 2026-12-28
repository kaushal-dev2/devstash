import { Mail } from 'lucide-react'
import { Link } from 'react-router'

interface CheckEmailProps {
  /** Left out when the address isn't known here (back from GitHub). */
  email?: string
  /** On /sign-in itself a link to /sign-in would change nothing: reset instead. */
  onBack?: () => void
}

// Shown in place of the form when allauth wants the email confirmed first.
// allauth sends at most one link per address every 3 minutes, so a quick second
// try sends nothing new: the wording doesn't promise a fresh email.
export function CheckEmail({ email, onBack }: CheckEmailProps) {
  const backClass = 'text-sm text-primary hover:underline'
  return (
    <div role="status" className="space-y-4 text-center">
      <Mail className="mx-auto size-10 text-muted-foreground" aria-hidden="true" />
      <div className="space-y-1">
        <h2 className="text-lg font-semibold">Check your email</h2>
        <p className="text-sm text-muted-foreground">
          Open the link we sent to{' '}
          {email ? <span className="font-medium text-foreground">{email}</span> : 'your email'}{' '}
          to finish signing in. A new link goes out at most every few minutes.
        </p>
      </div>
      {onBack ? (
        <button type="button" onClick={onBack} className={backClass}>
          Back to sign in
        </button>
      ) : (
        <Link to="/sign-in" className={backClass}>
          Back to sign in
        </Link>
      )}
    </div>
  )
}
