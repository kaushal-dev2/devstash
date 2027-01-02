// Adapted from DevStash by Brad Traversy, MIT License.
import { FolderOpen, Menu, X } from 'lucide-react'
import { type KeyboardEvent, useRef, useState } from 'react'
import { Link } from 'react-router'

import { AccountLink } from '@/components/homepage/AccountLink'
import { Button } from '@/components/ui/button'
import { useSession } from '@/hooks/useAuth'

const SECTION_LINKS = [
  { label: 'Features', href: '#features' },
  { label: 'Pricing', href: '#pricing' },
]

const MENU_ID = 'home-menu'

/** The homepage's top bar. On phones its links move into a menu. */
export function HomeNavbar() {
  const [menuOpen, setMenuOpen] = useState(false)
  const menuButtonRef = useRef<HTMLButtonElement>(null)

  function closeOnEscape(event: KeyboardEvent) {
    if (event.key !== 'Escape' || !menuOpen) return
    setMenuOpen(false)
    // The focused link disappears with the menu, so focus goes back to its button.
    menuButtonRef.current?.focus()
  }

  return (
    <header
      onKeyDown={closeOnEscape}
      className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-xl"
    >
      <nav aria-label="Main" className="mx-auto max-w-6xl px-6">
        <div className="flex h-16 items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5 text-lg font-bold">
            <FolderOpen className="size-7" aria-hidden="true" />
            DevStash
          </Link>
          <div className="hidden gap-8 md:flex">
            <SectionLinks />
          </div>
          <div className="hidden items-center gap-3 md:flex">
            <AccountButtons />
          </div>
          <Button
            ref={menuButtonRef}
            variant="ghost"
            size="icon"
            className="md:hidden"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            aria-controls={menuOpen ? MENU_ID : undefined}
            onClick={() => setMenuOpen(!menuOpen)}
          >
            {menuOpen ? <X className="size-6" /> : <Menu className="size-6" />}
          </Button>
        </div>
        {menuOpen && (
          <div id={MENU_ID} className="flex flex-col gap-3 border-t border-border py-4 md:hidden">
            <SectionLinks onNavigate={() => setMenuOpen(false)} />
            <AccountButtons />
          </div>
        )}
      </nav>
    </header>
  )
}

interface SectionLinksProps {
  onNavigate?: () => void
}

function SectionLinks({ onNavigate }: SectionLinksProps) {
  return SECTION_LINKS.map(({ label, href }) => (
    <a
      key={href}
      href={href}
      onClick={onNavigate}
      className="py-1 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
    >
      {label}
    </a>
  ))
}

function AccountButtons() {
  const isSignedIn = Boolean(useSession().data)
  return (
    <>
      {!isSignedIn && (
        <Button asChild variant="outline">
          <Link to="/sign-in">Sign In</Link>
        </Button>
      )}
      <AccountLink label="Get Started" />
    </>
  )
}
