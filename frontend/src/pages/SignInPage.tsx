import { Link } from 'react-router'

import { AuthCard } from '@/components/auth/AuthCard'
import { AuthPageGate } from '@/components/auth/AuthPageGate'
import { EmailNotice } from '@/components/auth/EmailNotice'
import { GitHubButton } from '@/components/auth/GitHubButton'
import { SignInForm } from '@/components/auth/SignInForm'
import { useAuthLink } from '@/hooks/useAuthLink'

export function SignInPage() {
  const registerLink = useAuthLink('/register')
  return (
    <AuthPageGate>
      <AuthCard
        title="Sign in to DevStash"
        description="Enter your email and password"
        footer={
          <>
            Don&apos;t have an account?{' '}
            <Link to={registerLink} className="text-primary hover:underline">
              Create an account
            </Link>
          </>
        }
      >
        <div className="space-y-6">
          <SignInForm />
          <GitHubButton />
          <EmailNotice />
        </div>
      </AuthCard>
    </AuthPageGate>
  )
}
