// Adapted from DevStash by Brad Traversy, MIT License.
import { Code, FolderOpen, Heart, type LucideIcon, Star } from 'lucide-react'

import { Card, CardContent } from '@/components/ui/card'
import type { DashboardStats } from '@/types/dashboard'

interface StatCardProps {
  title: string
  value: number
  icon: LucideIcon
  /** Tailwind classes for the icon colour and its tinted square. */
  colorClassName: string
}

function StatCard({ title, value, icon: Icon, colorClassName }: StatCardProps) {
  return (
    // justify-center: when one label wraps (about 1024px), the grid stretches every
    // card in the row to its height, and the shorter cards keep their content centred.
    <Card className="justify-center py-0">
      <CardContent className="flex-row items-center gap-4 px-4 py-3">
        <div
          className={`flex size-10 shrink-0 items-center justify-center rounded-lg ${colorClassName}`}
        >
          <Icon className="size-5" aria-hidden="true" />
        </div>
        <div>
          <p className="text-2xl font-bold">{value}</p>
          <p className="text-sm text-muted-foreground">{title}</p>
        </div>
      </CardContent>
    </Card>
  )
}

interface StatsCardsProps {
  stats: DashboardStats
}

export function StatsCards({ stats }: StatsCardsProps) {
  // Fixed colours, so they are Tailwind classes, not inline styles.
  // "/12" matches DevStash's "20" hex alpha (about 12%).
  const statItems: StatCardProps[] = [
    {
      title: 'Total Items',
      value: stats.total_items,
      icon: Code,
      colorClassName: 'bg-[#3b82f6]/12 text-[#3b82f6]',
    },
    {
      title: 'Collections',
      value: stats.total_collections,
      icon: FolderOpen,
      colorClassName: 'bg-[#8b5cf6]/12 text-[#8b5cf6]',
    },
    {
      title: 'Favorite Items',
      value: stats.favorite_items,
      icon: Star,
      colorClassName: 'bg-[#f97316]/12 text-[#f97316]',
    },
    {
      title: 'Favorite Collections',
      value: stats.favorite_collections,
      icon: Heart,
      colorClassName: 'bg-[#ec4899]/12 text-[#ec4899]',
    },
  ]

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
      {statItems.map((stat) => (
        <StatCard key={stat.title} {...stat} />
      ))}
    </div>
  )
}
