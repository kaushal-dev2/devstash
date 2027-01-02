// Adapted from DevStash by Brad Traversy, MIT License.
import { Loader2 } from 'lucide-react'
import { type FormEvent, useState } from 'react'

import { FormError } from '@/components/billing/FormError'
import { CollectionFormFields } from '@/components/collections/CollectionForm'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { NO_FORM_ERRORS, toFormErrors, type FormErrors } from '@/lib/formErrors'
import type { CollectionInput } from '@/types/collection'

interface CollectionDialogProps {
  open: boolean
  onClose: () => void
  title: string
  description: string
  submitLabel: string
  savingLabel: string
  initialValues: CollectionInput
  saving: boolean
  /** Save the values; resolve on success, reject with the API error. */
  onSave: (values: CollectionInput) => Promise<unknown>
}

/** The form dialog behind New Collection and Edit Collection. */
export function CollectionDialog({
  open,
  onClose,
  title,
  description,
  submitLabel,
  savingLabel,
  initialValues,
  saving,
  onSave,
}: CollectionDialogProps) {
  const [values, setValues] = useState(initialValues)
  const [errors, setErrors] = useState<FormErrors>(NO_FORM_ERRORS)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrors(NO_FORM_ERRORS)
    onSave(values).catch((error: unknown) => setErrors(toFormErrors(error)))
  }

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && !saving && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <CollectionFormFields
            values={values}
            onChange={(field, value) => setValues((current) => ({ ...current, [field]: value }))}
            errors={errors.fields}
            disabled={saving}
          />
          <FormError errors={errors} onUpgrade={onClose} />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
              {saving ? savingLabel : submitLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
