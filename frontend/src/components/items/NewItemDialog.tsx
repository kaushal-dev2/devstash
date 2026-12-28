// Adapted from DevStash by Brad Traversy, MIT License.
import { Loader2 } from 'lucide-react'
import { createElement, type FormEvent, type ReactNode, useState } from 'react'
import { toast } from 'sonner'

import { FormAlert } from '@/components/auth/FormFields'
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
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { useCreateItem } from '@/hooks/useItems'
import { useItemTypes } from '@/hooks/useItemTypes'
import { NO_FORM_ERRORS, toFormErrors, type FormErrors } from '@/lib/formErrors'
import { CREATABLE_TYPES, getItemTypeIcon, typeFields } from '@/lib/itemTypes'
import { parseTags } from '@/lib/tags'

interface NewItemDialogProps {
  open: boolean
  defaultType: string
  onClose: () => void
}

function typeLabel(name: string): string {
  return `${name.charAt(0).toUpperCase()}${name.slice(1)}`
}

export function NewItemDialog({ open, defaultType, onClose }: NewItemDialogProps) {
  const createItem = useCreateItem()
  const itemTypes = (useItemTypes().data ?? []).filter((type) =>
    (CREATABLE_TYPES as readonly string[]).includes(type.name),
  )
  const [type, setType] = useState(defaultType)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [content, setContent] = useState('')
  const [url, setUrl] = useState('')
  const [language, setLanguage] = useState('')
  const [tags, setTags] = useState('')
  const [errors, setErrors] = useState<FormErrors>(NO_FORM_ERRORS)
  const fields = typeFields(type)
  const saving = createItem.isPending

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrors(NO_FORM_ERRORS)
    createItem.mutate(
      { type, title, description, content, url, language, tags: parseTags(tags) },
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
          <Field id="item-description" label="Description" errors={errors.fields.description}>
            <Input
              id="item-description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              disabled={saving}
              {...invalidProps('item-description', errors.fields.description)}
            />
          </Field>
          {fields.content && (
            <Field id="item-content" label="Content" errors={errors.fields.content}>
              <Textarea
                id="item-content"
                rows={8}
                className="font-mono text-sm"
                value={content}
                onChange={(event) => setContent(event.target.value)}
                disabled={saving}
                {...invalidProps('item-content', errors.fields.content)}
              />
            </Field>
          )}
          {fields.language && (
            <Field id="item-language" label="Language" errors={errors.fields.language}>
              <Input
                id="item-language"
                placeholder="typescript"
                maxLength={30}
                value={language}
                onChange={(event) => setLanguage(event.target.value)}
                disabled={saving}
                {...invalidProps('item-language', errors.fields.language)}
              />
            </Field>
          )}
          {fields.url && (
            <Field id="item-url" label="URL" errors={errors.fields.url}>
              <Input
                id="item-url"
                type="url"
                required
                placeholder="https://"
                value={url}
                onChange={(event) => setUrl(event.target.value)}
                disabled={saving}
                {...invalidProps('item-url', errors.fields.url)}
              />
            </Field>
          )}
          <Field id="item-tags" label="Tags" errors={errors.fields.tags}>
            <Input
              id="item-tags"
              placeholder="react, hooks"
              value={tags}
              onChange={(event) => setTags(event.target.value)}
              disabled={saving}
              {...invalidProps('item-tags', errors.fields.tags)}
            />
          </Field>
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

/** aria attributes that tie a field to its error messages. */
function invalidProps(id: string, errors: string[] | undefined) {
  const invalid = (errors?.length ?? 0) > 0
  return { 'aria-invalid': invalid, 'aria-describedby': invalid ? `${id}-error` : undefined }
}

interface FieldProps {
  id: string
  label: string
  errors?: string[]
  children: ReactNode
}

/** A label, its control, and the server's messages for that field under it. */
function Field({ id, label, errors = [], children }: FieldProps) {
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
