// Adapted from DevStash by Brad Traversy, MIT License.
import { Loader2 } from 'lucide-react'
import { type FormEvent, useState } from 'react'
import { toast } from 'sonner'

import { FormAlert } from '@/components/auth/FormFields'
import { Field, ItemFormFields, type ItemFormValues } from '@/components/items/ItemFormFields'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Separator } from '@/components/ui/separator'
import { SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { useUpdateItem } from '@/hooks/useItems'
import { invalidProps, NO_FORM_ERRORS, toFormErrors, type FormErrors } from '@/lib/formErrors'
import { typeLabel } from '@/lib/itemTypes'
import { parseTags } from '@/lib/tags'
import type { ItemDetail } from '@/types/item'

interface ItemEditFormProps {
  item: ItemDetail
  onDone: () => void
}

/** The drawer's edit mode: the item's fields, filled in, with Save and Cancel.
 * The type stays as it is. */
export function ItemEditForm({ item, onDone }: ItemEditFormProps) {
  const updateItem = useUpdateItem(item.id)
  const [title, setTitle] = useState(item.title)
  const [values, setValues] = useState<ItemFormValues>({
    description: item.description,
    content: item.content,
    url: item.url,
    language: item.language,
    tags: item.tags.join(', '),
    collection_ids: item.collections.map((collection) => collection.id),
  })
  const [errors, setErrors] = useState<FormErrors>(NO_FORM_ERRORS)
  const saving = updateItem.isPending

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrors(NO_FORM_ERRORS)
    updateItem.mutate(
      { title, ...values, tags: parseTags(values.tags) },
      {
        onSuccess: () => {
          toast.success('Item updated')
          onDone()
        },
        onError: (error) => setErrors(toFormErrors(error)),
      },
    )
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <SheetHeader className="p-6 pr-12 pb-0">
        <SheetTitle className="text-lg">Edit {typeLabel(item.item_type.name)}</SheetTitle>
        <SheetDescription className="sr-only">Change the details of {item.title}</SheetDescription>
      </SheetHeader>
      <div className="flex gap-2 px-6 py-3">
        <Button type="submit" size="sm" disabled={saving}>
          {saving && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
          {saving ? 'Saving…' : 'Save'}
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={onDone} disabled={saving}>
          Cancel
        </Button>
      </div>
      <Separator />
      <div className="space-y-4 p-6">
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
          type={item.item_type.name}
          values={values}
          onChange={(field, value) => setValues((current) => ({ ...current, [field]: value }))}
          errors={errors.fields}
          disabled={saving}
        />
        <FormAlert message={errors.general} />
      </div>
    </form>
  )
}
