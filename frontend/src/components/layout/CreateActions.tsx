// Adapted from DevStash by Brad Traversy, MIT License.
import { FilePlus, FolderPlus, Plus } from 'lucide-react'
import { useMatch } from 'react-router'

import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useNewCollectionDialog } from '@/hooks/useNewCollectionDialog'
import { useNewItemDialog } from '@/hooks/useNewItemDialog'
import { creatableTypeFromRoute } from '@/lib/itemTypes'

// New Item opens the dialog on the current items page's type (else Snippet).
// One "+" menu below 768px, and two buttons from 768px.
export function CreateActions() {
  const { openNewItem } = useNewItemDialog()
  const { openNewCollection } = useNewCollectionDialog()
  // The top bar sits outside the page's route, so useParams can't see :type here.
  const itemsPage = useMatch('/items/:type')
  const newItem = () => openNewItem(creatableTypeFromRoute(itemsPage?.params.type))

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button size="icon" className="md:hidden" aria-label="Create new">
            <Plus className="size-5" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={newItem}>
            <FilePlus className="mr-2 size-4" aria-hidden="true" />
            New Item
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={openNewCollection}>
            <FolderPlus className="mr-2 size-4" aria-hidden="true" />
            New Collection
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Button variant="outline" size="sm" className="hidden md:inline-flex" onClick={openNewCollection}>
        New Collection
      </Button>
      <Button size="sm" className="hidden md:inline-flex" onClick={newItem}>
        New Item
      </Button>
    </>
  )
}
