// Adapted from DevStash by Brad Traversy, MIT License.
import { FolderOpen } from 'lucide-react'

import { ApiStatus } from '@/components/health/ApiStatus'

const FOOTER_LINKS = [
  { label: 'Features', href: '#features' },
  { label: 'Pricing', href: '#pricing' },
  // Django's Swagger page, so a normal link: React Router doesn't know it.
  { label: 'API docs', href: '/api/docs/' },
  { label: 'Source code', href: 'https://github.com/kaushal-dev2/devstash' },
]

export function HomeFooter() {
  return (
    <footer className="border-t border-border py-12">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-6">
        <div className="flex flex-col justify-between gap-8 md:flex-row">
          <div className="space-y-3">
            <p className="flex items-center gap-2.5 text-lg font-bold">
              <FolderOpen className="size-6" aria-hidden="true" />
              DevStash
            </p>
            <p className="max-w-xs text-sm leading-relaxed text-muted-foreground">
              One place for your snippets, prompts, commands, notes, files and links.
            </p>
            <ApiStatus />
          </div>
          <nav aria-label="Footer">
            <ul className="flex flex-wrap gap-x-8 gap-y-3">
              {FOOTER_LINKS.map(({ label, href }) => (
                <li key={label}>
                  <a
                    href={href}
                    className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <p className="border-t border-border pt-6 text-sm text-muted-foreground">
          A portfolio project built with Django and React. Design based on{' '}
          <a
            href="https://github.com/bradtraversy/devstash"
            className="underline underline-offset-4 hover:text-foreground"
          >
            DevStash by Brad Traversy
          </a>{' '}
          (MIT License).
        </p>
      </div>
    </footer>
  )
}
