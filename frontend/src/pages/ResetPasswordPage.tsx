import { Loader2 } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router'

import { AuthCard } from '@/components/auth/AuthCard'
import { ResetPasswordForm } from '@/components/auth/ResetPasswordForm'
import { usePasswordResetKey } from '@/hooks/useAuth'

const SIGN_IN_LINK = (
  <Link to="/sign-in" className="text-primary hover:underline">
    Sign in
  </Link>
)

/** The page a reset email opens: check the key, then take the new password. */
export function ResetPasswordPage() {
  // React Router decodes the key from the path, which is what allauth wants.
  const { key = '' } = useParams()
  const keyCheck = usePasswordResetKey(key)
  const [done, setDone] = useState(false)

  if (done) {
    return (
      <AuthCard
        title="Password changed"
        description="Sign in with your new password."
        footer={<>Ready? {SIGN_IN_LINK}</>}
      >
        <p className="text-center text-sm text-muted-foreground">Your password is updated.</p>
      </AuthCard>
    )
  }

  if (keyCheck.isPending) {
    return (
      <AuthCard title="Choose a new password" description="Checking your link…" footer={null}>
        <Loader2 className="mx-auto size-8 animate-spin text-muted-foreground" aria-hidden />
      </AuthCard>
    )
  }

  if (keyCheck.isError) {
    return (
      <AuthCard
        title="Link not valid"
        description="This link is invalid or has expired."
        footer={
          <Link to="/forgot-password" className="text-primary hover:underline">
            Request a new link
          </Link>
        }
      >
        <p className="text-center text-sm text-muted-foreground">
          Reset links work once and expire.
        </p>
      </AuthCard>
    )
  }

  return (
    <AuthCard
      title="Choose a new password"
      description={`For ${keyCheck.data.data.user.email}`}
      footer={<>Remembered it? {SIGN_IN_LINK}</>}
    >
      <ResetPasswordForm resetKey={key} onDone={() => setDone(true)} />
    </AuthCard>
  )
}
