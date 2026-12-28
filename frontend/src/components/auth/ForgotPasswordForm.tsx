// Adapted from DevStash by Brad Traversy, MIT License.
import { CheckCircle, Loader2 } from 'lucide-react'
import { type FormEvent, useState } from 'react'

import { FormAlert, TextField } from '@/components/auth/FormFields'
import { Button } from '@/components/ui/button'
import { useRequestPasswordReset } from '@/hooks/useAuth'
import { NO_FORM_ERRORS, toFormErrors, type FormErrors } from '@/lib/formErrors'

// The message after sending never says whether the account exists: allauth
// answers the same either way, so the page can't tell anyone else.
export function ForgotPasswordForm() {
  const requestReset = useRequestPasswordReset()
  const [email, setEmail] = useState('')
  const [errors, setErrors] = useState<FormErrors>(NO_FORM_ERRORS)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrors(NO_FORM_ERRORS)
    requestReset.mutate({ email }, { onError: (error) => setErrors(toFormErrors(error)) })
  }

  if (requestReset.isSuccess) {
    return (
      <div role="status" className="space-y-3 text-center">
        <CheckCircle className="mx-auto size-10 text-primary" aria-hidden="true" />
        <p className="text-sm text-muted-foreground">
          If an account exists for{' '}
          <span className="font-medium text-foreground">{email}</span>, we&apos;ve sent a reset
          link.
        </p>
      </div>
    )
  }

  const sending = requestReset.isPending
  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <TextField
        id="email"
        label="Email"
        type="email"
        autoComplete="email"
        value={email}
        onChange={setEmail}
        errors={errors.fields.email}
        disabled={sending}
      />
      <FormAlert message={errors.general} />
      <Button type="submit" className="w-full" disabled={sending}>
        {sending && <Loader2 className="mr-2 size-4 animate-spin" aria-hidden="true" />}
        {sending ? 'Sending…' : 'Send reset link'}
      </Button>
    </form>
  )
}
