import { Mail } from 'lucide-react'
import { Link } from 'react-router'

interface CheckEmailProps {
  email: string
  /** On /sign-in itself a link to /sign-in would change nothing: reset instead. */
  onBack?: () => void
}

// Shown in place of the form when allauth wants the email confirmed first.
export function CheckEmail({ email, onBack }: CheckEmailProps) {
  const backClass = 'text-sm text-primary hover:underline'
  return (
    <div role="status" className="space-y-4 text-center">
      <Mail className="mx-auto size-10 text-muted-foreground" aria-hidden="true" />
      <div className="space-y-1">
        <h2 className="text-lg font-semibold">Check your email</h2>
        <p className="text-sm text-muted-foreground">
          We sent a link to <span className="font-medium text-foreground">{email}</span>. Open
          it to finish signing in.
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
