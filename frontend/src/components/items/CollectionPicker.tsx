// Adapted from DevStash by Brad Traversy, MIT License.
import { ChevronDown } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useCollectionOptions } from '@/hooks/useCollections'
import { invalidProps } from '@/lib/formErrors'

interface CollectionPickerProps {
  id: string
  /** The chosen collections' ids. */
  value: string[]
  onChange: (value: string[]) => void
  errors?: string[]
  disabled: boolean
}

/** A dropdown of the user's collections with a checkbox each. The menu stays
 * open while ticking, so several can be chosen in one go. */
export function CollectionPicker({ id, value, onChange, errors, disabled }: CollectionPickerProps) {
  const options = useCollectionOptions()
  const all = options.data ?? []
  const chosen = all.filter((option) => value.includes(option.id))
  const invalid = invalidProps(id, errors)
  // The label names the button "Collections"; the choice is read as its description.
  const describedBy = [`${id}-value`, invalid['aria-describedby']].filter(Boolean).join(' ')

  function toggle(collectionId: string, checked: boolean) {
    onChange(checked ? [...value, collectionId] : value.filter((v) => v !== collectionId))
  }

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          className="w-full justify-between font-normal"
          disabled={disabled || options.isPending}
          aria-invalid={invalid['aria-invalid']}
          aria-describedby={describedBy}
        >
          <span id={`${id}-value`} className="truncate">
            {chosen.length === 0 ? 'None' : chosen.map((option) => option.name).join(', ')}
          </span>
          <ChevronDown className="size-4 opacity-50" aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="max-h-64 w-(--radix-dropdown-menu-trigger-width) overflow-y-auto">
        {options.isError && <p className="px-2 py-1.5 text-sm text-destructive">Couldn&apos;t load collections.</p>}
        {options.isSuccess && all.length === 0 && (
          <p className="px-2 py-1.5 text-sm text-muted-foreground">No collections yet.</p>
        )}
        {all.map((option) => (
          <DropdownMenuCheckboxItem
            key={option.id}
            checked={value.includes(option.id)}
            onCheckedChange={(checked) => toggle(option.id, checked === true)}
            onSelect={(event) => event.preventDefault()}
          >
            {option.name}
          </DropdownMenuCheckboxItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
