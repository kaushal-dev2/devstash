// Adapted from DevStash by Brad Traversy, MIT License.
import { Loader2 } from 'lucide-react'
import { type FormEvent, useState } from 'react'
import { toast } from 'sonner'

import { FormError } from '@/components/billing/FormError'
import {
  DescriptionField,
  Field,
  ItemFormFields,
  type ItemFormValues,
} from '@/components/items/ItemFormFields'
import { ItemTypeField } from '@/components/items/ItemTypeField'
import { UploadFields } from '@/components/items/UploadFields'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { useCreateItem, useUploadFile } from '@/hooks/useItems'
import { invalidProps, NO_FORM_ERRORS, toFormErrors, type FormErrors } from '@/lib/formErrors'
import { isUploadType, typeLabel } from '@/lib/itemTypes'
import { parseTags } from '@/lib/tags'
import { checkFiles, toUploadErrors } from '@/lib/uploads'
import type { UploadType } from '@/types/item'

const EMPTY_VALUES: ItemFormValues = {
  description: '',
  content: '',
  url: '',
  language: '',
  tags: '',
  collection_ids: [],
}

interface NewItemDialogProps {
  open: boolean
  defaultType: string
  onClose: () => void
}

export function NewItemDialog({ open, defaultType, onClose }: NewItemDialogProps) {
  const createItem = useCreateItem()
  const uploadFile = useUploadFile()
  const [type, setType] = useState(defaultType)
  const [title, setTitle] = useState('')
  const [values, setValues] = useState<ItemFormValues>(EMPTY_VALUES)
  const [file, setFile] = useState<File | null>(null)
  const [errors, setErrors] = useState<FormErrors>(NO_FORM_ERRORS)
  const saving = createItem.isPending || uploadFile.isPending

  function handleTypeChange(newType: string) {
    setType(newType)
    // A file picked for one type isn't valid for the other.
    setFile(null)
    setErrors(NO_FORM_ERRORS)
  }

  function handleFileChange(newFile: File | null, problem?: string) {
    setFile(newFile)
    setErrors(problem ? { fields: { file: [problem] } } : NO_FORM_ERRORS)
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrors(NO_FORM_ERRORS)
    if (isUploadType(type)) upload(type)
    else create()
  }

  function upload(uploadType: UploadType) {
    if (!file) return handleFileChange(null, checkFiles(uploadType, []) ?? undefined)
    uploadFile.mutate(
      { type: uploadType, file, title, description: values.description },
      {
        onSuccess: () => {
          toast.success(`${typeLabel(uploadType)} uploaded`)
          onClose()
        },
        onError: (error) => setErrors(toUploadErrors(error)),
      },
    )
  }

  function create() {
    createItem.mutate(
      { type, title, ...values, tags: parseTags(values.tags) },
      {
        onSuccess: () => {
          toast.success('Item created')
          onClose()
        },
        onError: (error) => setErrors(toFormErrors(error)),
      },
    )
  }

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && !saving && onClose()}>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>New {typeLabel(type)}</DialogTitle>
          <DialogDescription>Save it to your stash.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <ItemTypeField
            value={type}
            onChange={handleTypeChange}
            errors={errors.fields.type}
            disabled={saving}
          />
          {isUploadType(type) && (
            <UploadFields
              type={type}
              file={file}
              onChange={handleFileChange}
              errors={errors.fields.file}
              disabled={saving}
            />
          )}
          <Field id="item-title" label="Title" errors={errors.fields.title}>
            <Input
              id="item-title"
              required={!isUploadType(type)}
              placeholder={isUploadType(type) ? 'Defaults to the file name' : undefined}
              maxLength={200}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              disabled={saving}
              {...invalidProps('item-title', errors.fields.title)}
            />
          </Field>
          {isUploadType(type) ? (
            <DescriptionField
              value={values.description}
              onChange={(description) => setValues((current) => ({ ...current, description }))}
              errors={errors.fields.description}
              disabled={saving}
            />
          ) : (
            <ItemFormFields
              type={type}
              values={values}
              onChange={(field, value) => setValues((current) => ({ ...current, [field]: value }))}
              errors={errors.fields}
              disabled={saving}
            />
          )}
          <FormError errors={errors} onUpgrade={onClose} />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
              {submitLabel(type, saving)}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function submitLabel(type: string, saving: boolean): string {
  if (!saving) return 'Create'
  return isUploadType(type) ? 'Uploading…' : 'Creating…'
}
