import type { ChangeEvent } from 'react'

import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

interface TextFieldProps {
  id: string
  label: string
  type: 'email' | 'password'
  value: string
  onChange: (value: string) => void
  errors?: string[]
  disabled: boolean
  autoComplete: string
}

/** A labelled input with its error messages under it. */
export function TextField({ id, label, errors = [], onChange, ...input }: TextFieldProps) {
  const errorId = `${id}-error`
  const invalid = errors.length > 0
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        required
        aria-invalid={invalid}
        aria-describedby={invalid ? errorId : undefined}
        onChange={(event: ChangeEvent<HTMLInputElement>) => onChange(event.target.value)}
        {...input}
      />
      {invalid && (
        <div id={errorId} className="space-y-1 text-sm text-destructive">
          {errors.map((message) => (
            <p key={message}>{message}</p>
          ))}
        </div>
      )}
    </div>
  )
}

interface FormAlertProps {
  message?: string
}

/** An error that belongs to no single field, such as "can't reach the server". */
export function FormAlert({ message }: FormAlertProps) {
  if (!message) return null
  return (
    <p role="alert" className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
      {message}
    </p>
  )
}
