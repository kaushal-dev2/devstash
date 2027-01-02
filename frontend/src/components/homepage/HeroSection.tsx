// Adapted from DevStash by Brad Traversy, MIT License.
import { ArrowDown, ArrowRight } from 'lucide-react'

import { AccountLink } from '@/components/homepage/AccountLink'
import { ChaosAnimation } from '@/components/homepage/ChaosAnimation'
import { DashboardPreview } from '@/components/homepage/DashboardPreview'
import { FadeIn } from '@/components/homepage/FadeIn'
import { Button } from '@/components/ui/button'

export function HeroSection() {
  return (
    <section className="flex flex-col items-center px-6 pt-16 pb-20 text-center md:pt-24">
      <div className="max-w-3xl">
        <h1 className="mb-5 text-4xl leading-tight font-extrabold tracking-tight md:text-6xl">
          Stop Losing Your{' '}
          <span className="block bg-linear-to-r from-blue-500 to-blue-300 bg-clip-text text-transparent">
            Developer Knowledge
          </span>
        </h1>
        <p className="mx-auto mb-8 max-w-xl leading-relaxed text-muted-foreground md:text-lg">
          Your snippets, prompts, commands and notes are scattered across Notion, GitHub, Slack and
          a dozen browser tabs. DevStash brings them all into one searchable hub.
        </p>
        <div className="flex flex-wrap justify-center gap-4">
          <AccountLink label="Get Started Free" size="lg" className="px-8 text-base" />
          <Button asChild variant="outline" size="lg" className="px-8 text-base">
            <a href="#features">See Features</a>
          </Button>
        </div>
      </div>
      <FadeIn className="mt-16 flex w-full max-w-5xl flex-col items-center gap-6 md:flex-row md:gap-8">
        <div className="w-full flex-1">
          <PictureLabel>Your knowledge today…</PictureLabel>
          <ChaosAnimation />
        </div>
        <div
          aria-hidden="true"
          className="shrink-0 text-muted-foreground motion-safe:animate-pulse-arrow"
        >
          <ArrowRight className="size-12 max-md:hidden" />
          <ArrowDown className="size-12 md:hidden" />
        </div>
        <div className="w-full flex-1">
          <PictureLabel>…with DevStash</PictureLabel>
          <DashboardPreview />
        </div>
      </FadeIn>
    </section>
  )
}

function PictureLabel({ children }: { children: string }) {
  return (
    <p className="mb-3 text-xs font-semibold tracking-widest text-muted-foreground uppercase">
      {children}
    </p>
  )
}
