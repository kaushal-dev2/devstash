// Adapted from DevStash by Brad Traversy, MIT License.
import { Loader2 } from 'lucide-react'
import { type FormEvent, useState } from 'react'

import { FormAlert, TextField } from '@/components/auth/FormFields'
import { Button } from '@/components/ui/button'
import { useResetPassword } from '@/hooks/useAuth'
import { NO_FORM_ERRORS, toFormErrors, type FormErrors } from '@/lib/formErrors'

interface ResetPasswordFormProps {
  resetKey: string
  onDone: () => void
}

// allauth takes one password; "confirm" is checked here only. A key error
// (used or expired while the form was open) has no field here, so it shows
// above the button.
export function ResetPasswordForm({ resetKey, onDone }: ResetPasswordFormProps) {
  const resetPassword = useResetPassword()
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
    resetPassword.mutate(
      { key: resetKey, password },
      {
        onSuccess: onDone,
        onError: (error) => {
          const formErrors = toFormErrors(error)
          const keyError = formErrors.fields.key?.[0]
          setErrors(keyError ? { ...formErrors, general: keyError } : formErrors)
        },
      },
    )
  }

  const sending = resetPassword.isPending
  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <TextField
        id="password"
        label="New password"
        type="password"
        autoComplete="new-password"
        value={password}
        onChange={setPassword}
        errors={errors.fields.password}
        disabled={sending}
      />
      <TextField
        id="confirm-password"
        label="Confirm new password"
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
        {sending ? 'Saving…' : 'Set new password'}
      </Button>
    </form>
  )
}
