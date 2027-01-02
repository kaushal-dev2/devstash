// Adapted from DevStash by Brad Traversy, MIT License.
import { Link } from 'react-router'

import { PlanCard } from '@/components/billing/PlanCard'
import { AccountLink } from '@/components/homepage/AccountLink'
import { FadeIn } from '@/components/homepage/FadeIn'
import { PlanCardSkeleton } from '@/components/homepage/PlanCardSkeleton'
import { SectionHeading } from '@/components/homepage/SectionHeading'
import { Button } from '@/components/ui/button'
import { useSession } from '@/hooks/useAuth'
import { usePlans } from '@/hooks/usePlans'
import type { Plan } from '@/types/plan'

/** The plans from the API. If they can't be loaded, only this section says so. */
export function PricingSection() {
  const plans = usePlans()
  return (
    <section id="pricing" className="scroll-mt-16 bg-card/40 py-20 md:py-28">
      <div className="mx-auto max-w-4xl px-6">
        <FadeIn className="mb-12 text-center">
          <SectionHeading title="Simple, Transparent" highlight="Pricing" />
          <p className="text-muted-foreground">Start free. Upgrade when you need more room.</p>
        </FadeIn>
        {plans.isPending && (
          <div className="grid gap-6 md:grid-cols-2">
            <span className="sr-only">Loading plans…</span>
            <PlanCardSkeleton />
            <PlanCardSkeleton />
          </div>
        )}
        {plans.isError && !plans.data && (
          <p className="text-center text-muted-foreground">
            Couldn&apos;t load the plans. Try again later.
          </p>
        )}
        {plans.data && (
          <FadeIn className="grid gap-6 md:grid-cols-2">
            {plans.data.map((plan) => (
              <PlanCard key={plan.id} plan={plan} headingLevel="h3">
                <PlanLink plan={plan} />
              </PlanCard>
            ))}
          </FadeIn>
        )}
        <p className="mt-8 text-center text-sm text-muted-foreground">
          This is a portfolio project: payments run in test mode and no real money is taken.
        </p>
      </div>
    </section>
  )
}

/** To /register, or to /upgrade for a signed-in user, where the plans can be bought. */
function PlanLink({ plan }: { plan: Plan }) {
  const isSignedIn = Boolean(useSession().data)
  if (!isSignedIn) return <AccountLink label="Get Started" className="w-full" />
  return (
    <Button asChild variant="outline" className="w-full">
      <Link to="/upgrade">{plan.id === 'pro' ? 'See Pro in the app' : 'See your usage'}</Link>
    </Button>
  )
}
