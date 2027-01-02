import { Skeleton } from '@/components/ui/skeleton'

// One bar per line of a PlanCard's list.
const FEATURE_LINES = ['w-20', 'w-28', 'w-32', 'w-44']

/** A plan card's outline while the plans load, about as tall, so the page doesn't jump. */
export function PlanCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex flex-col gap-6 rounded-xl border border-border bg-card p-6 md:p-8"
    >
      <div className="space-y-2">
        <Bar className="h-6 w-14" />
        <Bar className="h-10 w-36" />
        <Bar className="h-4 w-52" />
      </div>
      <div className="flex flex-col gap-4">
        {FEATURE_LINES.map((width) => (
          <Bar key={width} className={`h-4 ${width}`} />
        ))}
      </div>
      <Bar className="h-9 w-full" />
    </div>
  )
}

function Bar({ className }: { className: string }) {
  return <Skeleton className={`motion-reduce:animate-none ${className}`} />
}
