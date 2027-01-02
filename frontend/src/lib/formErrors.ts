import { ApiError, type FieldErrors } from '@/api/client'

export interface FormErrors {
  fields: FieldErrors
  general?: string
  /** The server's stable name for a refused action, such as `limit_reached`. */
  code?: string
}

export const NO_FORM_ERRORS: FormErrors = { fields: {} }

const TRY_AGAIN = 'Something went wrong. Try again.'

/** Split a failed request into errors under fields and one general message. */
export function toFormErrors(error: unknown): FormErrors {
  if (!(error instanceof ApiError)) return { fields: {}, general: TRY_AGAIN }
  if (error.status === 0) return { fields: {}, general: "Can't reach the server. Try again." }
  if (error.status === 429) {
    return { fields: {}, general: 'Too many attempts. Wait a minute, then try again.' }
  }
  if (Object.keys(error.fieldErrors).length > 0) {
    return { fields: error.fieldErrors, general: error.detail }
  }
  return { fields: {}, general: error.detail ?? TRY_AGAIN, code: error.code }
}

/** aria attributes that tie a field to its error messages. */
export function invalidProps(id: string, errors: string[] | undefined) {
  const invalid = (errors?.length ?? 0) > 0
  return { 'aria-invalid': invalid, 'aria-describedby': invalid ? `${id}-error` : undefined }
}
