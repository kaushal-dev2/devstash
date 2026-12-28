// Adapted from DevStash by Brad Traversy, MIT License.
import { Loader2 } from 'lucide-react'
import { type FormEvent, useState } from 'react'
import { Link } from 'react-router'

import { CheckEmail } from '@/components/auth/CheckEmail'
import { FormAlert, TextField } from '@/components/auth/FormFields'
import { Button } from '@/components/ui/button'
import { useSignIn } from '@/hooks/useAuth'
import { NO_FORM_ERRORS, toFormErrors, type FormErrors } from '@/lib/formErrors'

// Signed in: the session query holds the user, and AuthPageGate redirects.
// Email not confirmed yet: allauth sent a new link, so say where it went.
export function SignInForm() {
  const signIn = useSignIn()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<FormErrors>(NO_FORM_ERRORS)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrors(NO_FORM_ERRORS)
    signIn.mutate({ email, password }, { onError: (error) => setErrors(toFormErrors(error)) })
  }

  if (signIn.data?.kind === 'verify_email') {
    return <CheckEmail email={email} onBack={() => signIn.reset()} />
  }

  const sending = signIn.isPending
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
        autoComplete="current-password"
        value={password}
        onChange={setPassword}
        errors={errors.fields.password}
        disabled={sending}
      />
      <div className="text-right">
        <Link to="/forgot-password" className="text-sm text-primary hover:underline">
          Forgot password?
        </Link>
      </div>
      <FormAlert message={errors.general} />
      <Button type="submit" className="w-full" disabled={sending}>
        {sending && <Loader2 className="mr-2 size-4 animate-spin" aria-hidden="true" />}
        {sending ? 'Signing in…' : 'Sign in'}
      </Button>
    </form>
  )
}
