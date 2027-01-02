// Adapted from DevStash by Brad Traversy, MIT License.
import { AISection } from '@/components/homepage/AISection'
import { CTASection } from '@/components/homepage/CTASection'
import { FeaturesSection } from '@/components/homepage/FeaturesSection'
import { HeroSection } from '@/components/homepage/HeroSection'
import { HomeFooter } from '@/components/homepage/HomeFooter'
import { HomeNavbar } from '@/components/homepage/HomeNavbar'
import { PricingSection } from '@/components/homepage/PricingSection'

/** The public page at /: what DevStash does and what it costs. */
export function HomePage() {
  return (
    <>
      <HomeNavbar />
      <main>
        <HeroSection />
        <FeaturesSection />
        <AISection />
        <PricingSection />
        <CTASection />
      </main>
      <HomeFooter />
    </>
  )
}
