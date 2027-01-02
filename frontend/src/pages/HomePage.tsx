// Adapted from DevStash by Brad Traversy, MIT License.
import { useEffect } from 'react'

import { AISection } from '@/components/homepage/AISection'
import { CTASection } from '@/components/homepage/CTASection'
import { FeaturesSection } from '@/components/homepage/FeaturesSection'
import { HeroSection } from '@/components/homepage/HeroSection'
import { HomeFooter } from '@/components/homepage/HomeFooter'
import { HomeNavbar } from '@/components/homepage/HomeNavbar'
import { PricingSection } from '@/components/homepage/PricingSection'

/** The public page at /: what DevStash does and what it costs. */
export function HomePage() {
  // For a link straight to /#pricing: the browser looks for the section before
  // React has drawn it, finds nothing and stays at the top.
  useEffect(() => {
    document.getElementById(window.location.hash.slice(1))?.scrollIntoView()
  }, [])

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
