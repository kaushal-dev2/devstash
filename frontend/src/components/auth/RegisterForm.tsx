// Adapted from DevStash by Brad Traversy, MIT License.
import { Loader2 } from 'lucide-react'
import { type FormEvent, useState } from 'react'

import { CheckEmail } from '@/components/auth/CheckEmail'
import { FormAlert, TextField } from '@/components/auth/FormFields'
import { Button } from '@/components/ui/button'
import { useSignUp } from '@/hooks/useAuth'
import { NO_FORM_ERRORS, toFormErrors, type FormErrors } from '@/lib/formErrors'

// allauth takes one password; "confirm password" is checked here only. The
// server checks Django's password rules and that the email is free.
export function RegisterForm() {
  const signUp = useSignUp()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [errors, setErrors] = useState<FormErrors>(NO_FORM_ERRORS)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (password !== confirmPassword) {
      setErrors({ fields: { confirmPassword: ["Passwords don't match."] } })
      return
    }
    setErrors(NO_FORM_ERRORS)
    signUp.mutate({ email, password }, { onError: (error) => setErrors(toFormErrors(error)) })
  }

  // With verification required, the account waits for its email link.
  if (signUp.data?.kind === 'verify_email') return <CheckEmail email={email} />

  const sending = signUp.isPending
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
      <TextField
        id="password"
        label="Password"
        type="password"
        autoComplete="new-password"
        value={password}
        onChange={setPassword}
        errors={errors.fields.password}
        disabled={sending}
      />
      <TextField
        id="confirm-password"
        label="Confirm password"
        type="password"
        autoComplete="new-password"
        value={confirmPassword}
        onChange={setConfirmPassword}
        errors={errors.fields.confirmPassword}
        disabled={sending}
      />
      <FormAlert message={errors.general} />
      <Button type="submit" className="w-full" disabled={sending}>
        {sending && <Loader2 className="mr-2 size-4 animate-spin" aria-hidden="true" />}
        {sending ? 'Creating account…' : 'Create account'}
      </Button>
    </form>
  )
}
