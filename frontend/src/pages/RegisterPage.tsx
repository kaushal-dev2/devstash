import { Link } from 'react-router'

import { AuthCard } from '@/components/auth/AuthCard'
import { AuthPageGate } from '@/components/auth/AuthPageGate'
import { EmailNotice } from '@/components/auth/EmailNotice'
import { GitHubButton } from '@/components/auth/GitHubButton'
import { RegisterForm } from '@/components/auth/RegisterForm'
import { useAuthLink } from '@/hooks/useAuthLink'

export function RegisterPage() {
  const signInLink = useAuthLink('/sign-in')
  return (
    <AuthPageGate>
      <AuthCard
        title="Create an account"
        description="Start stashing your snippets, prompts and links"
        footer={
          <>
            Already have an account?{' '}
            <Link to={signInLink} className="text-primary hover:underline">
              Sign in
            </Link>
          </>
        }
      >
        <div className="space-y-6">
          <RegisterForm />
          <GitHubButton />
          <EmailNotice />
        </div>
      </AuthCard>
    </AuthPageGate>
  )
}
