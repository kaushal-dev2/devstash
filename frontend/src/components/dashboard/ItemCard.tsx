// Adapted from DevStash by Brad Traversy, MIT License.
import { Check, Copy, Pin, Star } from 'lucide-react'
import { createElement, useEffect, useRef, useState } from 'react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { formatRelativeDate } from '@/lib/format'
import { getItemTypeIcon } from '@/lib/itemTypes'
import type { ItemSummary } from '@/types/item'

const MAX_TAGS = 3
const COPIED_MS = 2000

interface ItemCardProps {
  item: ItemSummary
}

// Clicking the card opens the item drawer from step 19.
export function ItemCard({ item }: ItemCardProps) {
  const color = item.item_type.color
  const copyText = item.content || item.url

  return (
    <Card className="group relative border-l-3 border-transparent py-0" style={{ borderLeftColor: color }}>
      <CardContent className="flex-row items-start gap-3 px-4 pt-6 pb-14">
        <div
          className="flex size-10 shrink-0 items-center justify-center rounded-full"
          // DevStash's tint: the type colour with a "20" hex alpha (about 12%).
          style={{ backgroundColor: `${color}20` }}
        >
          {/* createElement, not <Icon />: the icon is a fixed lucide component looked up
              by name, and the lint rule only allows looked-up components inside a map. */}
          {createElement(getItemTypeIcon(item.item_type.icon), {
            className: 'size-5',
            style: { color },
            'aria-hidden': true,
          })}
        </div>
        <div className="min-w-0 flex-1">
          <ItemTitle item={item} />
          {item.description && (
            <p className="mt-1 line-clamp-1 text-sm text-muted-foreground">{item.description}</p>
          )}
        </div>
        <span className="shrink-0 text-xs text-muted-foreground">
          {formatRelativeDate(item.updated_at)}
        </span>
      </CardContent>

      <ItemTags tags={item.tags} />

      {copyText && <CopyButton text={copyText} />}
    </Card>
  )
}

interface ItemTitleProps {
  item: ItemSummary
}

// The title, with the pin and star marks. Hidden text lets screen readers announce them.
function ItemTitle({ item }: ItemTitleProps) {
  return (
    <div className="flex items-center gap-2">
      <h3 className="truncate font-semibold">{item.title}</h3>
      {item.is_pinned && (
        <span className="shrink-0" title="Pinned">
          <Pin className="size-4 text-muted-foreground" aria-hidden="true" />
          <span className="sr-only">Pinned</span>
        </span>
      )}
      {item.is_favorite && (
        <span className="shrink-0" title="Favorite">
          <Star className="size-4 fill-yellow-500 text-yellow-500" aria-hidden="true" />
          <span className="sr-only">Favorite</span>
        </span>
      )}
    </div>
  )
}

interface ItemTagsProps {
  tags: string[]
}

// Up to 3 tags, pinned to the card's bottom-left corner.
function ItemTags({ tags }: ItemTagsProps) {
  if (tags.length === 0) {
    return null
  }

  return (
    <ul className="absolute bottom-3 left-4 flex flex-wrap gap-1" aria-label="Tags">
      {tags.slice(0, MAX_TAGS).map((tag) => (
        <li key={tag}>
          <Badge variant="secondary" className="text-xs text-muted-foreground">
            {tag}
          </Badge>
        </li>
      ))}
    </ul>
  )
}

interface CopyButtonProps {
  text: string
}

function CopyButton({ text }: CopyButtonProps) {
  const [copied, setCopied] = useState(false)
  const timerRef = useRef<number | undefined>(undefined)

  // Stop the "copied" timer if the card leaves the page first.
  useEffect(() => () => window.clearTimeout(timerRef.current), [])

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      // Copying can fail (no permission, insecure page). The icon just stays as it was.
      return
    }
    setCopied(true)
    window.clearTimeout(timerRef.current)
    timerRef.current = window.setTimeout(() => setCopied(false), COPIED_MS)
  }

  return (
    <Button
      variant="ghost"
      size="icon-sm"
      className="absolute right-2 bottom-3 opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100"
      onClick={handleCopy}
      aria-label={copied ? 'Copied' : 'Copy'}
    >
      {copied ? (
        <Check className="size-4 text-green-500" aria-hidden="true" />
      ) : (
        <Copy className="size-4 text-muted-foreground" aria-hidden="true" />
      )}
    </Button>
  )
}
