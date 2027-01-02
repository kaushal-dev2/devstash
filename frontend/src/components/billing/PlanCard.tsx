// Adapted from DevStash by Brad Traversy, MIT License.
import { Check, X } from 'lucide-react'
import type { ReactNode } from 'react'

import { formatPaise } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { Plan } from '@/types/plan'

interface PlanCardProps {
  plan: Plan
  /** h3 where the cards sit under a section's own h2. */
  headingLevel?: 'h2' | 'h3'
  /** What's at the bottom: a button, or what the user has. */
  children: ReactNode
}

/** One plan: its price, what it includes and its action. */
export function PlanCard({ plan, headingLevel: Heading = 'h2', children }: PlanCardProps) {
  const isPro = plan.id === 'pro'
  return (
    <section
      aria-labelledby={`plan-${plan.id}`}
      className={cn(
        'flex flex-col gap-6 rounded-xl border border-border bg-card p-6 md:p-8',
        isPro && 'border-primary/50',
      )}
    >
      <div className="space-y-1">
        <Heading id={`plan-${plan.id}`} className="text-lg font-bold">
          {plan.name}
        </Heading>
        <p className="flex items-baseline gap-1">
          <span className="text-4xl font-extrabold tracking-tight">
            {formatPaise(plan.price_paise, plan.currency)}
          </span>
          <span className="text-sm text-muted-foreground">{duration(plan.duration_days)}</span>
        </p>
        <p className="text-sm text-muted-foreground">
          {isPro ? "One payment. It doesn't renew by itself." : 'No payment needed.'}
        </p>
      </div>
      <ul className="flex flex-1 flex-col gap-3">
        {features(plan).map(({ text, included }) => (
          <li
            key={text}
            className={cn('flex items-center gap-2.5 text-sm', !included && 'text-muted-foreground')}
          >
            {included ? (
              <Check className="size-4 shrink-0 text-green-500" aria-hidden="true" />
            ) : (
              <X className="size-4 shrink-0" aria-hidden="true" />
            )}
            <span>
              {!included && <span className="sr-only">Not included: </span>}
              {text}
            </span>
          </li>
        ))}
      </ul>
      {children}
    </section>
  )
}

interface Feature {
  text: string
  included: boolean
}

function features(plan: Plan): Feature[] {
  return [
    { text: limitText(plan.item_limit, 'items'), included: true },
    { text: limitText(plan.collection_limit, 'collections'), included: true },
    { text: 'Files and images', included: true },
    { text: 'AI features (coming soon)', included: plan.id === 'pro' },
  ]
}

function limitText(limit: number | null, what: string): string {
  return limit === null ? `Unlimited ${what}` : `${limit} ${what}`
}

function duration(days: number | null): string {
  if (days === null) return 'forever'
  return days === 365 ? 'for a year' : `for ${days} days`
}
