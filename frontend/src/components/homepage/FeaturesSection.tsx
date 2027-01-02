// Adapted from DevStash by Brad Traversy, MIT License.
import {
  Code,
  FileText,
  FolderOpen,
  type LucideIcon,
  Search,
  Sparkles,
  Terminal,
} from 'lucide-react'

import { FadeIn } from '@/components/homepage/FadeIn'
import { SectionHeading } from '@/components/homepage/SectionHeading'

interface Feature {
  icon: LucideIcon
  title: string
  description: string
  /** Full class names: Tailwind only generates the classes it finds in the code. */
  iconClass: string
}

const FEATURES: Feature[] = [
  {
    icon: Code,
    title: 'Code Snippets',
    description:
      'Save reusable code in a real editor with syntax highlighting, and copy it with one click.',
    iconClass: 'bg-blue-500/15 text-blue-400',
  },
  {
    icon: Sparkles,
    title: 'AI Prompts',
    description:
      'Keep your best prompts for ChatGPT, Claude and other AI tools in a library of your own.',
    iconClass: 'bg-amber-500/15 text-amber-400',
  },
  {
    icon: Search,
    title: 'Search Everything',
    description:
      'Press Ctrl+K anywhere in the app to search titles, content, tags and types at once.',
    iconClass: 'bg-cyan-500/15 text-cyan-400',
  },
  {
    icon: Terminal,
    title: 'Commands',
    description: 'Keep the terminal commands you use most at hand. No more digging in your history.',
    iconClass: 'bg-green-500/15 text-green-400',
  },
  {
    icon: FileText,
    title: 'Files & Images',
    description:
      'Upload small files and images to share between devices. Experimental: each one is deleted after an hour.',
    iconClass: 'bg-slate-500/20 text-slate-300',
  },
  {
    icon: FolderOpen,
    title: 'Collections',
    description: 'Group related items by project, topic or workflow. One item can be in several.',
    iconClass: 'bg-indigo-500/15 text-indigo-400',
  },
]

export function FeaturesSection() {
  return (
    <section id="features" className="scroll-mt-16 bg-card/40 py-20 md:py-28">
      <div className="mx-auto max-w-6xl px-6">
        <FadeIn className="mb-14 text-center">
          <SectionHeading title="Everything You Need," highlight="One Place" />
          <p className="mx-auto max-w-lg leading-relaxed text-muted-foreground">
            Stop switching between tools. DevStash keeps your developer resources organized and
            searchable.
          </p>
        </FadeIn>
        <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature) => (
            <li key={feature.title}>
              <FadeIn className="h-full">
                <FeatureCard feature={feature} />
              </FadeIn>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

function FeatureCard({ feature }: { feature: Feature }) {
  const { icon: Icon, title, description, iconClass } = feature
  return (
    <div className="h-full rounded-xl border border-border bg-card p-6">
      <div className={`mb-5 flex size-12 items-center justify-center rounded-lg ${iconClass}`}>
        <Icon className="size-6" aria-hidden="true" />
      </div>
      <h3 className="mb-2 text-lg font-bold">{title}</h3>
      <p className="text-sm leading-relaxed text-muted-foreground">{description}</p>
    </div>
  )
}
