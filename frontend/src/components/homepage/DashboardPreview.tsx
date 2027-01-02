// Adapted from DevStash by Brad Traversy, MIT License.
import { cn } from '@/lib/utils'

// The colours of the seven item types, as in the app's own sidebar.
const TYPES = [
  { label: 'Snippets', dot: 'bg-blue-500' },
  { label: 'Prompts', dot: 'bg-violet-500' },
  { label: 'Commands', dot: 'bg-orange-500' },
  { label: 'Notes', dot: 'bg-yellow-300' },
  { label: 'Files', dot: 'bg-gray-500' },
  { label: 'Images', dot: 'bg-pink-500' },
  { label: 'Links', dot: 'bg-emerald-500' },
]

const GROUPS = [
  {
    title: 'Collections',
    cards: ['border-t-blue-500', 'border-t-violet-500', 'border-t-orange-500', 'border-t-emerald-500'],
  },
  {
    title: 'Recent items',
    cards: ['border-t-pink-500', 'border-t-blue-500', 'border-t-yellow-300', 'border-t-gray-500'],
  },
]

/** A small drawing of the dashboard: everything sorted. */
export function DashboardPreview() {
  return (
    <div
      aria-hidden="true"
      className="flex h-56 flex-col overflow-hidden rounded-xl border border-border bg-card text-left md:h-72"
    >
      <div className="flex shrink-0 items-center justify-between border-b border-border bg-muted/50 px-3 py-2">
        <div className="h-2 w-24 rounded bg-muted-foreground/30" />
        <div className="size-3.5 rounded-full bg-blue-500" />
      </div>
      <div className="flex min-h-0 flex-1">
        <div className="flex w-24 shrink-0 flex-col gap-2 border-r border-border bg-muted/50 p-3">
          {TYPES.map(({ label, dot }) => (
            <div key={label} className="flex items-center gap-1.5">
              <span className={cn('size-1.5 shrink-0 rounded-full', dot)} />
              <span className="text-[0.5625rem] leading-none text-muted-foreground">{label}</span>
            </div>
          ))}
        </div>
        <div className="flex flex-1 flex-col gap-2 overflow-hidden p-3">
          {GROUPS.map(({ title, cards }) => (
            <div key={title} className="space-y-1.5">
              <p className="text-[0.5625rem] leading-none font-bold text-muted-foreground">
                {title}
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {cards.map((color) => (
                  <PreviewCard key={color} color={color} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function PreviewCard({ color }: { color: string }) {
  return (
    <div className={cn('flex flex-col gap-1.5 rounded-lg border-t-3 bg-muted p-2', color)}>
      <div className="h-1 w-3/5 rounded-sm bg-muted-foreground/60" />
      <div className="h-[3px] w-11/12 rounded-sm bg-muted-foreground/25" />
      <div className="h-[3px] w-1/2 rounded-sm bg-muted-foreground/25" />
    </div>
  )
}
