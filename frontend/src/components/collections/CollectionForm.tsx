import { Field } from '@/components/items/ItemFormFields'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { invalidProps } from '@/lib/formErrors'
import type { FieldErrors } from '@/api/client'
import type { CollectionInput } from '@/types/collection'

interface CollectionFormFieldsProps {
  values: CollectionInput
  onChange: (field: keyof CollectionInput, value: string) => void
  errors: FieldErrors
  disabled: boolean
}

/** Name and Description, shared by the New and Edit collection dialogs. */
export function CollectionFormFields({ values, onChange, errors, disabled }: CollectionFormFieldsProps) {
  return (
    <>
      <Field id="collection-name" label="Name" errors={errors.name}>
        <Input
          id="collection-name"
          required
          maxLength={100}
          placeholder="React Patterns"
          value={values.name}
          onChange={(event) => onChange('name', event.target.value)}
          disabled={disabled}
          {...invalidProps('collection-name', errors.name)}
        />
      </Field>
      <Field id="collection-description" label="Description" errors={errors.description}>
        <Textarea
          id="collection-description"
          rows={3}
          maxLength={500}
          placeholder="What goes in it?"
          value={values.description}
          onChange={(event) => onChange('description', event.target.value)}
          disabled={disabled}
          {...invalidProps('collection-description', errors.description)}
        />
      </Field>
    </>
  )
}
