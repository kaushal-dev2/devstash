// Adapted from DevStash by Brad Traversy, MIT License.
import { Check, Sparkles } from 'lucide-react'

import { FadeIn } from '@/components/homepage/FadeIn'
import { SectionHeading } from '@/components/homepage/SectionHeading'

const PLANNED = [
  'Tag suggestions based on the content',
  'Short summaries of long snippets',
  'One-click explanations of your code',
  'Better wording for your prompts',
]

const EXAMPLE_TAGS = ['docker', 'django', 'compose', 'migrations', 'logs']

// Lines are short enough to fit a phone without scrolling.
const EXAMPLE_CODE = `# Build and start the containers
docker compose up -d --build

# Apply Django migrations
docker compose exec web \\
  python manage.py migrate

# Create an admin user
docker compose exec web \\
  python manage.py createsuperuser

# Follow the web server's logs
docker compose logs -f web

# Stop everything
docker compose down`

/** The AI features, which don't exist yet (S2), so all of it says "coming soon". */
export function AISection() {
  return (
    <section className="py-20 md:py-28">
      <div className="mx-auto grid max-w-6xl items-center gap-10 px-6 md:grid-cols-2 md:gap-16">
        <FadeIn>
          <span className="mb-5 inline-block rounded-full bg-amber-500 px-3 py-1 text-xs font-bold tracking-wide text-black uppercase">
            Coming soon
          </span>
          <SectionHeading title="AI-Powered" highlight="Productivity" />
          <p className="mb-8 leading-relaxed text-muted-foreground">
            Planned for Pro: let AI handle the busywork so you can focus on building.
          </p>
          <ul className="flex flex-col gap-4">
            {PLANNED.map((text) => (
              <li key={text} className="flex items-center gap-3 text-sm text-muted-foreground">
                <Check className="size-5 shrink-0 text-amber-500" aria-hidden="true" />
                {text}
              </li>
            ))}
          </ul>
        </FadeIn>
        <FadeIn className="min-w-0">
          <CodeExample />
        </FadeIn>
      </div>
    </section>
  )
}

function CodeExample() {
  return (
    <figure className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="flex items-center justify-between border-b border-border bg-muted/50 px-4 py-3">
        <div className="flex gap-2" aria-hidden="true">
          <span className="size-3 rounded-full bg-red-500" />
          <span className="size-3 rounded-full bg-amber-500" />
          <span className="size-3 rounded-full bg-green-500" />
        </div>
        <span className="font-mono text-xs text-muted-foreground">bash</span>
      </div>
      <pre
        // A keyboard user needs focus here to scroll long lines on a phone.
        tabIndex={0}
        aria-label="Example commands"
        className="overflow-x-auto p-4 font-mono text-[0.8125rem] leading-relaxed"
      >
        <code>
          {EXAMPLE_CODE.split('\n').map((line, index) => (
            <span key={index} className={line.startsWith('#') ? 'text-muted-foreground' : undefined}>
              {line}
              {'\n'}
            </span>
          ))}
        </code>
      </pre>
      <figcaption className="border-t border-border bg-amber-500/5 p-4">
        <span className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold tracking-wide text-amber-500 uppercase">
          <Sparkles className="size-3.5" aria-hidden="true" />
          Example of suggested tags
        </span>
        <span className="flex flex-wrap gap-2">
          {EXAMPLE_TAGS.map((tag) => (
            <span
              key={tag}
              className="rounded-full border border-border bg-muted px-3 py-1 font-mono text-xs text-muted-foreground"
            >
              {tag}
            </span>
          ))}
        </span>
      </figcaption>
    </figure>
  )
}
