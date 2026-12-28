// Adapted from DevStash by Brad Traversy, MIT License.
import type { ReactNode } from 'react'

import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import type { FieldErrors } from '@/api/client'
import { invalidProps } from '@/lib/formErrors'
import { typeFields } from '@/lib/itemTypes'

/** The text of an item's editable fields, as the form holds them. Tags stay one
 * comma-separated string until the form is sent. */
export interface ItemFormValues {
  description: string
  content: string
  url: string
  language: string
  tags: string
}

interface ItemFormFieldsProps {
  type: string
  values: ItemFormValues
  onChange: (field: keyof ItemFormValues, value: string) => void
  errors: FieldErrors
  disabled: boolean
}

/** Description, then Content, Language or URL as the type uses them, then Tags.
 * The New Item dialog and the drawer's edit mode share it, so the rules for each
 * type live in one place. */
export function ItemFormFields({ type, values, onChange, errors, disabled }: ItemFormFieldsProps) {
  const fields = typeFields(type)
  return (
    <>
      <Field id="item-description" label="Description" errors={errors.description}>
        <Input
          id="item-description"
          value={values.description}
          onChange={(event) => onChange('description', event.target.value)}
          disabled={disabled}
          {...invalidProps('item-description', errors.description)}
        />
      </Field>
      {fields.content && (
        <Field id="item-content" label="Content" errors={errors.content}>
          <Textarea
            id="item-content"
            rows={8}
            className="font-mono text-sm"
            value={values.content}
            onChange={(event) => onChange('content', event.target.value)}
            disabled={disabled}
            {...invalidProps('item-content', errors.content)}
          />
        </Field>
      )}
      {fields.language && (
        <Field id="item-language" label="Language" errors={errors.language}>
          <Input
            id="item-language"
            placeholder="typescript"
            maxLength={30}
            value={values.language}
            onChange={(event) => onChange('language', event.target.value)}
            disabled={disabled}
            {...invalidProps('item-language', errors.language)}
          />
        </Field>
      )}
      {fields.url && (
        <Field id="item-url" label="URL" errors={errors.url}>
          <Input
            id="item-url"
            type="url"
            required
            placeholder="https://"
            value={values.url}
            onChange={(event) => onChange('url', event.target.value)}
            disabled={disabled}
            {...invalidProps('item-url', errors.url)}
          />
        </Field>
      )}
      <Field id="item-tags" label="Tags" errors={errors.tags}>
        <Input
          id="item-tags"
          placeholder="react, hooks"
          value={values.tags}
          onChange={(event) => onChange('tags', event.target.value)}
          disabled={disabled}
          {...invalidProps('item-tags', errors.tags)}
        />
      </Field>
    </>
  )
}

interface FieldProps {
  id: string
  label: string
  errors?: string[]
  children: ReactNode
}

/** A label, its control, and the server's messages for that field under it. */
export function Field({ id, label, errors = [], children }: FieldProps) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {errors.length > 0 && (
        <div id={`${id}-error`} className="space-y-1 text-sm text-destructive">
          {errors.map((message) => (
            <p key={message}>{message}</p>
          ))}
        </div>
      )}
    </div>
  )
}
