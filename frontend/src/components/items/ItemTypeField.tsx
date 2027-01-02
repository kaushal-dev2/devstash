// Adapted from DevStash by Brad Traversy, MIT License.
import { createElement } from 'react'

import { Field } from '@/components/items/ItemFormFields'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useItemTypes } from '@/hooks/useItemTypes'
import { CREATABLE_TYPES, getItemTypeIcon, typeLabel } from '@/lib/itemTypes'

interface ItemTypeFieldProps {
  value: string
  onChange: (type: string) => void
  errors?: string[]
  disabled: boolean
}

/** The New Item dialog's type picker, with each type's icon. */
export function ItemTypeField({ value, onChange, errors, disabled }: ItemTypeFieldProps) {
  const itemTypes = (useItemTypes().data ?? []).filter((type) =>
    (CREATABLE_TYPES as readonly string[]).includes(type.name),
  )
  return (
    <Field id="item-type" label="Type" errors={errors}>
      <Select value={value} onValueChange={onChange} disabled={disabled}>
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
  )
}
