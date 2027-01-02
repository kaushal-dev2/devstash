// Adapted from DevStash by Brad Traversy, MIT License.
import { Loader2 } from 'lucide-react'
import { createElement, type FormEvent, useState } from 'react'
import { toast } from 'sonner'

import { FormAlert } from '@/components/auth/FormFields'
import { FileBox } from '@/components/items/FileBox'
import {
  DescriptionField,
  Field,
  ItemFormFields,
  type ItemFormValues,
} from '@/components/items/ItemFormFields'
import { UploadNotice } from '@/components/items/UploadNotice'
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useCreateItem, useUploadFile } from '@/hooks/useItems'
import { useItemTypes } from '@/hooks/useItemTypes'
import { invalidProps, NO_FORM_ERRORS, toFormErrors, type FormErrors } from '@/lib/formErrors'
import { CREATABLE_TYPES, getItemTypeIcon, isUploadType, typeLabel } from '@/lib/itemTypes'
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
  const itemTypes = (useItemTypes().data ?? []).filter((type) =>
    (CREATABLE_TYPES as readonly string[]).includes(type.name),
  )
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

  /** Keeps the file if it can be uploaded; otherwise says why not. */
  function handleChoose(uploadType: UploadType, files: File[]) {
    const problem = checkFiles(uploadType, files)
    setFile(problem ? null : files[0])
    setErrors(problem ? { fields: { file: [problem] } } : NO_FORM_ERRORS)
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrors(NO_FORM_ERRORS)
    if (isUploadType(type)) upload(type)
    else create()
  }

  function upload(uploadType: UploadType) {
    if (!file) return handleChoose(uploadType, [])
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
          <Field id="item-type" label="Type" errors={errors.fields.type}>
            <Select value={type} onValueChange={handleTypeChange} disabled={saving}>
              <SelectTrigger id="item-type" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {itemTypes.map((itemType) => (
                  <SelectItem key={itemType.name} value={itemType.name}>
                    {createElement(getItemTypeIcon(itemType.icon), {
                      className: 'size-4',
                      style: { color: itemType.color },
                      'aria-hidden': true,
                    })}
                    {typeLabel(itemType.name)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          {isUploadType(type) && (
            <>
              <UploadNotice />
              <Field id="item-file" label={typeLabel(type)} errors={errors.fields.file}>
                <FileBox
                  id="item-file"
                  type={type}
                  file={file}
                  onChoose={(files) => handleChoose(type, files)}
                  onRemove={() => {
                    setFile(null)
                    setErrors(NO_FORM_ERRORS)
                  }}
                  errors={errors.fields.file}
                  disabled={saving}
                />
              </Field>
            </>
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
          <FormAlert message={errors.general} />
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
