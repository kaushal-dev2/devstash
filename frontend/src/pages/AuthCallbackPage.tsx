import { Loader2 } from 'lucide-react'
import { Link, Navigate, useSearchParams } from 'react-router'

import { AuthCard } from '@/components/auth/AuthCard'
import { CheckEmail } from '@/components/auth/CheckEmail'
import { useGitHubReturn } from '@/hooks/useAuth'
import { safeNextPath } from '@/lib/safeNext'

interface CallbackProps {
  next: string
}

/** The page GitHub sign-in comes back to: on to `next`, or say what happened. */
export function AuthCallbackPage() {
  const [searchParams] = useSearchParams()
  const next = safeNextPath(searchParams.get('next'))
  const error = searchParams.get('error')
  if (error) return <DidNotFinish next={next} cancelled={error === 'cancelled'} />
  return <GitHubResult next={next} />
}

function GitHubResult({ next }: CallbackProps) {
  const result = useGitHubReturn()

  if (result.data?.kind === 'signed_in') return <Navigate to={next} replace />
  if (result.data?.kind === 'verify_email') {
    return (
      <AuthCard
        title="One more step"
        description="Your account's email isn't confirmed yet"
        footer={null}
      >
        <CheckEmail />
      </AuthCard>
    )
  }
  if (result.data?.kind === 'provider_signup') {
    return (
      <AuthCard
        title="Register with email instead"
        description="GitHub didn't share a verified email we can use"
        footer={
          <Link to="/register" className="text-primary hover:underline">
            Register with email
          </Link>
        }
      >
        <p className="text-center text-sm text-muted-foreground">
          Add and verify an email on GitHub to use it here, or register with your email.
        </p>
      </AuthCard>
    )
  }
  if (result.isPending) {
    return (
      <AuthCard title="Signing you in…" description="Back from GitHub" footer={null}>
        <Loader2 className="mx-auto size-8 animate-spin text-muted-foreground" aria-hidden />
      </AuthCard>
    )
  }
  return <DidNotFinish next={next} cancelled={false} />
}

function DidNotFinish({ next, cancelled }: CallbackProps & { cancelled: boolean }) {
  const signIn = `/sign-in?${new URLSearchParams({ next })}`
  return (
    <AuthCard
      title="GitHub sign-in didn't finish"
      description={cancelled ? 'You cancelled on GitHub.' : 'Something went wrong. Try again.'}
      footer={
        <Link to={signIn} className="text-primary hover:underline">
          Back to sign in
        </Link>
      }
    >
      <p className="text-center text-sm text-muted-foreground">You&apos;re not signed in.</p>
    </AuthCard>
  )
}
