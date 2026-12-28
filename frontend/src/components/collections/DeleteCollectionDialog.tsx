// Adapted from DevStash by Brad Traversy, MIT License.
import { Loader2 } from 'lucide-react'
import { useNavigate } from 'react-router'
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
import { useDeleteCollection } from '@/hooks/useCollections'
import { toFormErrors } from '@/lib/formErrors'
import type { CollectionDetail } from '@/types/collection'

interface DeleteCollectionDialogProps {
  collection: CollectionDetail
  open: boolean
  onOpenChange: (open: boolean) => void
}

/** Asks before deleting a collection; its items stay. Then back to /collections. */
export function DeleteCollectionDialog({ collection, open, onOpenChange }: DeleteCollectionDialogProps) {
  const deleteCollection = useDeleteCollection()
  const navigate = useNavigate()
  const deleting = deleteCollection.isPending

  function handleDelete() {
    deleteCollection.mutate(collection.id, {
      onSuccess: () => {
        toast.success('Collection deleted')
        onOpenChange(false)
        void navigate('/collections', { replace: true })
      },
      onError: (error) =>
        toast.error(toFormErrors(error).general ?? 'The collection could not be deleted.'),
    })
  }

  return (
    <AlertDialog open={open} onOpenChange={(isOpen) => !deleting && onOpenChange(isOpen)}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete collection?</AlertDialogTitle>
          <AlertDialogDescription>
            <span className="font-medium text-foreground">{collection.name}</span> will be
            deleted. Its items stay in your stash.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
          <Button variant="destructive" onClick={handleDelete} disabled={deleting}>
            {deleting && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
            {deleting ? 'Deleting…' : 'Delete'}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
