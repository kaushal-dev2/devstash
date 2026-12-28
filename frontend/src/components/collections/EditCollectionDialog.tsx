import { toast } from 'sonner'

import { CollectionDialog } from '@/components/collections/CollectionDialog'
import { useUpdateCollection } from '@/hooks/useCollections'
import type { CollectionDetail } from '@/types/collection'

interface EditCollectionDialogProps {
  collection: CollectionDetail
  open: boolean
  onClose: () => void
}

export function EditCollectionDialog({ collection, open, onClose }: EditCollectionDialogProps) {
  const updateCollection = useUpdateCollection(collection.id)

  return (
    <CollectionDialog
      open={open}
      onClose={onClose}
      title="Edit Collection"
      description="Rename it or change its description."
      submitLabel="Save"
      savingLabel="Saving…"
      initialValues={{ name: collection.name, description: collection.description }}
      saving={updateCollection.isPending}
      onSave={(values) =>
        updateCollection.mutateAsync(values).then(() => {
          toast.success('Collection updated')
          onClose()
        })
      }
    />
  )
}
