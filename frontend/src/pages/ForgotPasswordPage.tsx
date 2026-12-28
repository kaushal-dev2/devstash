import { Link } from 'react-router'

import { AuthCard } from '@/components/auth/AuthCard'
import { AuthPageGate } from '@/components/auth/AuthPageGate'
import { EmailNotice } from '@/components/auth/EmailNotice'
import { ForgotPasswordForm } from '@/components/auth/ForgotPasswordForm'

export function ForgotPasswordPage() {
  return (
    <AuthPageGate>
      <AuthCard
        title="Reset your password"
        description="Enter your email and we'll send you a reset link"
        footer={
          <Link to="/sign-in" className="text-primary hover:underline">
            Back to sign in
          </Link>
        }
      >
        <div className="space-y-6">
          <ForgotPasswordForm />
          <EmailNotice />
        </div>
      </AuthCard>
    </AuthPageGate>
  )
}
