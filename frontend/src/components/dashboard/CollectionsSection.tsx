// Adapted from DevStash by Brad Traversy, MIT License.
import { Link } from 'react-router'

import { CollectionCard } from '@/components/dashboard/CollectionCard'
import type { DashboardCollection } from '@/types/collection'

interface CollectionsSectionProps {
  collections: DashboardCollection[]
}

export function CollectionsSection({ collections }: CollectionsSectionProps) {
  return (
    <section aria-labelledby="dashboard-collections">
      <div className="mb-4 flex items-center justify-between">
        <h2 id="dashboard-collections" className="text-lg font-semibold">
          Collections
        </h2>
        <Link
          to="/collections"
          className="text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          View all
        </Link>
      </div>
      {collections.length === 0 ? (
        <p className="text-sm text-muted-foreground">No collections yet.</p>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {collections.map((collection) => (
            <CollectionCard key={collection.id} collection={collection} />
          ))}
        </div>
      )}
    </section>
  )
}
