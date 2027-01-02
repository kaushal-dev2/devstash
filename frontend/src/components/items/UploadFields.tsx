import { FileBox } from '@/components/items/FileBox'
import { Field } from '@/components/items/ItemFormFields'
import { UploadNotice } from '@/components/items/UploadNotice'
import { typeLabel } from '@/lib/itemTypes'
import { checkFiles } from '@/lib/uploads'
import type { UploadType } from '@/types/item'

interface UploadFieldsProps {
  type: UploadType
  file: File | null
  /** The new file, or null with what was wrong with the one picked. */
  onChange: (file: File | null, problem?: string) => void
  errors?: string[]
  disabled: boolean
}

/** What the New Item dialog adds for a file or image: the notice and the file box. */
export function UploadFields({ type, file, onChange, errors, disabled }: UploadFieldsProps) {
  function handleChoose(files: File[]) {
    const problem = checkFiles(type, files)
    if (problem) onChange(null, problem)
    else onChange(files[0])
  }

  return (
    <>
      <UploadNotice />
      <Field id="item-file" label={typeLabel(type)} errors={errors}>
        <FileBox
          // A new box for each type, so clearing the file on a type change moves no focus.
          key={type}
          id="item-file"
          type={type}
          file={file}
          onChoose={handleChoose}
          onRemove={() => onChange(null)}
          errors={errors}
          disabled={disabled}
        />
      </Field>
    </>
  )
}
