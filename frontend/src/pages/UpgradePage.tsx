// Adapted from DevStash by Brad Traversy, MIT License.
import { Sparkles } from 'lucide-react'

import { PlanCard } from '@/components/billing/PlanCard'
import { Button } from '@/components/ui/button'
import { useMe } from '@/hooks/useMe'
import { usePlans } from '@/hooks/usePlans'
import { formatLongDate } from '@/lib/format'
import type { Me, Plan, Usage, UsageCount } from '@/types/plan'

/** /upgrade: what the user has used, and what each plan gives. */
export function UpgradePage() {
  const me = useMe()
  const plans = usePlans()
  const failed = (me.isError && !me.data) || (plans.isError && !plans.data)

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <div className="space-y-2 text-center">
        <h1 className="flex items-center justify-center gap-2 text-2xl font-bold">
          <Sparkles className="size-6 text-primary" aria-hidden="true" />
          Plans
        </h1>
        {me.data && <p className="text-muted-foreground">{usageText(me.data.usage)}</p>}
      </div>
      {failed && (
        <p role="alert" className="text-center text-destructive">
          Couldn&apos;t load the plans. Try again later.
        </p>
      )}
      {!failed && !(me.data && plans.data) && (
        <p className="text-center text-muted-foreground">Loading plans…</p>
      )}
      {me.data && plans.data && (
        <div className="grid gap-6 md:grid-cols-2">
          {plans.data.map((plan) => (
            <PlanCard key={plan.id} plan={plan}>
              <PlanAction plan={plan} me={me.data} />
            </PlanCard>
          ))}
        </div>
      )}
    </div>
  )
}

interface PlanActionProps {
  plan: Plan
  me: Me
}

function PlanAction({ plan, me }: PlanActionProps) {
  if (plan.id === 'pro' && me.plan === 'pro' && me.pro_until) {
    return (
      <p className="text-center text-sm font-medium">
        You have Pro until {formatLongDate(me.pro_until)}
      </p>
    )
  }
  if (plan.id === 'pro') {
    // TODO(35): start the checkout.
    return (
      <Button className="w-full" disabled>
        Checkout coming soon
      </Button>
    )
  }
  if (me.plan === 'pro') return null
  return (
    <Button variant="outline" className="w-full" disabled>
      Current plan
    </Button>
  )
}

function usageText({ items, collections }: Usage): string {
  const counts = `${countText(items, 'item')} and ${countText(collections, 'collection')}`
  return `You're using ${counts}. Files and images don't count.`
}

function countText({ used, limit }: UsageCount, what: string): string {
  if (limit !== null) return `${used} of ${limit} ${what}s`
  return `${used} ${what}${used === 1 ? '' : 's'}`
}
