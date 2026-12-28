// Adapted from DevStash by Brad Traversy, MIT License.
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { useDeleteItem } from '@/hooks/useItems'
import { toFormErrors } from '@/lib/formErrors'
import type { ItemDetail } from '@/types/item'

interface DeleteItemDialogProps {
  item: ItemDetail
  open: boolean
  onOpenChange: (open: boolean) => void
  onDeleted: () => void
}

/** Asks before deleting an item for good. */
export function DeleteItemDialog({ item, open, onOpenChange, onDeleted }: DeleteItemDialogProps) {
  const deleteItem = useDeleteItem()
  const deleting = deleteItem.isPending

  function handleDelete() {
    deleteItem.mutate(item.id, {
      onSuccess: () => {
        toast.success('Item deleted')
        onOpenChange(false)
        onDeleted()
      },
      onError: (error) => toast.error(toFormErrors(error).general ?? 'The item could not be deleted.'),
    })
  }

  return (
    <AlertDialog open={open} onOpenChange={(isOpen) => !deleting && onOpenChange(isOpen)}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete item?</AlertDialogTitle>
          <AlertDialogDescription>
            <span className="font-medium text-foreground">{item.title}</span> will be deleted for
            good. This can&apos;t be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
          {/* A plain button, not AlertDialogAction, so the dialog stays open while the
              request runs and can show "Deleting…". */}
          <Button variant="destructive" onClick={handleDelete} disabled={deleting}>
            {deleting && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
            {deleting ? 'Deleting…' : 'Delete'}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
