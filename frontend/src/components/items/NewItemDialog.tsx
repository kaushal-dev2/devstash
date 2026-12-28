// Adapted from DevStash by Brad Traversy, MIT License.
import { Loader2 } from 'lucide-react'
import { createElement, type FormEvent, useState } from 'react'
import { toast } from 'sonner'

import { FormAlert } from '@/components/auth/FormFields'
import { Field, ItemFormFields, type ItemFormValues } from '@/components/items/ItemFormFields'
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
import { useCreateItem } from '@/hooks/useItems'
import { useItemTypes } from '@/hooks/useItemTypes'
import { invalidProps, NO_FORM_ERRORS, toFormErrors, type FormErrors } from '@/lib/formErrors'
import { CREATABLE_TYPES, getItemTypeIcon, typeLabel } from '@/lib/itemTypes'
import { parseTags } from '@/lib/tags'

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
  const itemTypes = (useItemTypes().data ?? []).filter((type) =>
    (CREATABLE_TYPES as readonly string[]).includes(type.name),
  )
  const [type, setType] = useState(defaultType)
  const [title, setTitle] = useState('')
  const [values, setValues] = useState<ItemFormValues>(EMPTY_VALUES)
  const [errors, setErrors] = useState<FormErrors>(NO_FORM_ERRORS)
  const saving = createItem.isPending

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrors(NO_FORM_ERRORS)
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
            <Select value={type} onValueChange={setType} disabled={saving}>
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
          <Field id="item-title" label="Title" errors={errors.fields.title}>
            <Input
              id="item-title"
              required
              maxLength={200}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              disabled={saving}
              {...invalidProps('item-title', errors.fields.title)}
            />
          </Field>
          <ItemFormFields
            type={type}
            values={values}
            onChange={(field, value) => setValues((current) => ({ ...current, [field]: value }))}
            errors={errors.fields}
            disabled={saving}
          />
          <FormAlert message={errors.general} />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
              {saving ? 'Creating…' : 'Create'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
