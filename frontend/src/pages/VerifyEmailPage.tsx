// Adapted from DevStash by Brad Traversy, MIT License.
import { Loader2 } from 'lucide-react'
import { Link, Navigate, useParams } from 'react-router'

import { AuthCard } from '@/components/auth/AuthCard'
import { FormAlert } from '@/components/auth/FormFields'
import { Button } from '@/components/ui/button'
import { useEmailVerificationKey, useVerifyEmail } from '@/hooks/useAuth'
import { toFormErrors } from '@/lib/formErrors'

const SIGN_IN_LINK = (
  <Link to="/sign-in" className="text-primary hover:underline">
    Sign in
  </Link>
)

/**
 * The page an email link opens. It checks the key, then confirms on a click
 * rather than on load, as allauth's own React example does. Not behind
 * AuthPageGate: a signed-in user (optional mode) can confirm their email too.
 */
export function VerifyEmailPage() {
  // React Router decodes the key ("%3A" back to ":"), which is what allauth wants.
  const { key = '' } = useParams()
  const keyCheck = useEmailVerificationKey(key)
  const verify = useVerifyEmail()

  if (verify.data?.kind === 'signed_in') return <Navigate to="/dashboard" replace />

  if (verify.data?.kind === 'sign_in') {
    return (
      <AuthCard
        title="Email confirmed"
        description="Sign in to continue."
        footer={<>Ready? {SIGN_IN_LINK}</>}
      >
        <p className="text-center text-sm text-muted-foreground">
          Your email address is confirmed.
        </p>
      </AuthCard>
    )
  }

  if (keyCheck.isPending) {
    return (
      <AuthCard title="Confirm your email" description="Checking your link…" footer={null}>
        <Loader2 className="mx-auto size-8 animate-spin text-muted-foreground" aria-hidden />
      </AuthCard>
    )
  }

  if (keyCheck.isError) {
    return (
      <AuthCard
        title="Link not valid"
        description="This link is invalid or has expired."
        footer={<>Signing in sends a new link. {SIGN_IN_LINK}</>}
      >
        <FormAlert message={toFormErrors(keyCheck.error).general} />
      </AuthCard>
    )
  }

  return (
    <AuthCard
      title="Confirm your email"
      description={`Confirm that ${keyCheck.data.data.email} is your email address.`}
      footer={<>Not you? {SIGN_IN_LINK}</>}
    >
      <div className="space-y-4">
        <FormAlert message={verify.error ? toFormErrors(verify.error).general : undefined} />
        <Button
          className="w-full"
          disabled={verify.isPending}
          onClick={() => verify.mutate(key)}
        >
          {verify.isPending && <Loader2 className="mr-2 size-4 animate-spin" aria-hidden />}
          {verify.isPending ? 'Confirming…' : 'Confirm'}
        </Button>
      </div>
    </AuthCard>
  )
}
