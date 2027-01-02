// Adapted from DevStash by Brad Traversy, MIT License.
import { AccountLink } from '@/components/homepage/AccountLink'
import { SectionHeading } from '@/components/homepage/SectionHeading'

/** The last call to sign up, above the footer. */
export function CTASection() {
  return (
    <section className="px-6 py-20 text-center md:py-28">
      <SectionHeading title="Ready to Organize Your" highlight="Developer Knowledge?" />
      <p className="mb-8 text-muted-foreground">Save your first snippet in under a minute.</p>
      <AccountLink label="Get Started Free" size="lg" className="px-8 text-base" />
    </section>
  )
}
