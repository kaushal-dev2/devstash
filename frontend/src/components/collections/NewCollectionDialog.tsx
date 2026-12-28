import { useNavigate } from 'react-router'
import { toast } from 'sonner'

import { CollectionDialog } from '@/components/collections/CollectionDialog'
import { useCreateCollection } from '@/hooks/useCollections'

interface NewCollectionDialogProps {
  open: boolean
  onClose: () => void
}

/** Create a collection, then open its page. */
export function NewCollectionDialog({ open, onClose }: NewCollectionDialogProps) {
  const createCollection = useCreateCollection()
  const navigate = useNavigate()

  return (
    <CollectionDialog
      open={open}
      onClose={onClose}
      title="New Collection"
      description="Group related items together."
      submitLabel="Create"
      savingLabel="Creating…"
      initialValues={{ name: '', description: '' }}
      saving={createCollection.isPending}
      onSave={(values) =>
        createCollection.mutateAsync(values).then((collection) => {
          toast.success('Collection created')
          onClose()
          void navigate(`/collections/${collection.id}`)
        })
      }
    />
  )
}
