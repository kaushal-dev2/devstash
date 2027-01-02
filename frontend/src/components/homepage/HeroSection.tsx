// Adapted from DevStash by Brad Traversy, MIT License.
import { AccountLink } from '@/components/homepage/AccountLink'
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
    </section>
  )
}
