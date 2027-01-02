import { Link } from 'react-router'

import { FormAlert } from '@/components/auth/FormFields'
import type { FormErrors } from '@/lib/formErrors'

interface FormErrorProps {
  errors: FormErrors
  /** Called when the upgrade link is followed, so the dialog can close. */
  onUpgrade: () => void
}

/** A form's general error. At a plan's limit, it also links to the upgrade page. */
export function FormError({ errors, onUpgrade }: FormErrorProps) {
  if (!errors.general) return null
  return (
    <div className="space-y-2">
      <FormAlert message={errors.general} />
      {errors.code === 'limit_reached' && (
        <Link
          to="/upgrade"
          onClick={onUpgrade}
          className="inline-block text-sm text-primary underline underline-offset-4"
        >
          Upgrade to Pro
        </Link>
      )}
    </div>
  )
}
