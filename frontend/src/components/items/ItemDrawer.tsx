// Adapted from DevStash by Brad Traversy, MIT License.
import { Calendar, Check, Copy, Download, FolderOpen, Pencil, Pin, Star, Tag, Trash2 } from 'lucide-react'
import { createElement, type ComponentType, type ReactNode, useState } from 'react'
import { Link } from 'react-router'
import { toast } from 'sonner'

import { ApiError } from '@/api/client'
import { CodeEditor } from '@/components/items/CodeEditor'
import { EditorHeader } from '@/components/items/EditorHeader'
import { LazyMarkdownView } from '@/components/items/LazyMarkdownView'
import { DeleteItemDialog } from '@/components/items/DeleteItemDialog'
import { ExpiryBadge } from '@/components/items/ExpiryBadge'
import { ItemEditForm } from '@/components/items/ItemEditForm'
import { UploadSection } from '@/components/items/UploadSection'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Skeleton } from '@/components/ui/skeleton'
import { useCopy } from '@/hooks/useCopy'
import { useItem, useToggleItemFavorite, useToggleItemPin } from '@/hooks/useItems'
import { toFormErrors } from '@/lib/formErrors'
import { formatLongDate } from '@/lib/format'
import { getItemTypeIcon, isUploadType, typeLabel, typePluralLabel } from '@/lib/itemTypes'
import { downloadUrl } from '@/lib/uploads'
import { cn } from '@/lib/utils'
import type { ItemDetail } from '@/types/item'

// Code types get a monospace block; prompts and notes read as wrapped text.
// Step 22 replaces both with Monaco and the markdown view.
const CODE_TYPES = new Set(['snippet', 'command'])

interface ItemDrawerProps {
  itemId: string | null
  onClose: () => void
  /** After closing, instead of Radix's default (its own trigger, which this has none of). */
  onClosed?: () => void
}

export function ItemDrawer({ itemId, onClose, onClosed }: ItemDrawerProps) {
  const { data: item, error, isPending } = useItem(itemId)
  // A refetch that finds the item gone (an expired upload, say) still keeps the old data.
  const missing = isMissing(error)

  return (
    <Sheet open={itemId !== null} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side="right"
        // Same data-[side=right] prefix as the Sheet's own widths, or those win.
        className="gap-0 overflow-y-auto p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-xl"
        onCloseAutoFocus={(event) => {
          event.preventDefault()
          onClosed?.()
        }}
      >
        {item && !missing ? (
          // Keyed by id, so edit mode and the delete dialog reset for each item.
          <ItemPanel key={item.id} item={item} onDeleted={onClose} onLeave={onClose} />
        ) : isPending ? (
          <DrawerSkeleton />
        ) : (
          <DrawerError error={error} />
        )}
      </SheetContent>
    </Sheet>
  )
}

function DrawerSkeleton() {
  return (
    <>
      <SheetHeader className="sr-only">
        <SheetTitle>Loading item</SheetTitle>
        <SheetDescription>Loading the item&apos;s details</SheetDescription>
      </SheetHeader>
      <div className="space-y-6 p-6" aria-hidden="true" data-testid="drawer-skeleton">
        <div className="flex items-center gap-3">
          <Skeleton className="size-10 rounded-full" />
          <div className="space-y-2">
            <Skeleton className="h-5 w-48" />
            <Skeleton className="h-5 w-24" />
          </div>
        </div>
        <Skeleton className="h-9 w-full" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-40 w-full" />
      </div>
    </>
  )
}

function isMissing(error: Error | null): boolean {
  return error instanceof ApiError && error.status === 404
}

interface DrawerErrorProps {
  error: Error | null
}

function DrawerError({ error }: DrawerErrorProps) {
  const missing = isMissing(error)
  return (
    <SheetHeader className="p-6">
      <SheetTitle>{missing ? 'Item not found' : 'Something went wrong'}</SheetTitle>
      <SheetDescription role="alert">
        {missing ? "This item doesn't exist any more." : "Couldn't load this item."}
      </SheetDescription>
    </SheetHeader>
  )
}

interface ItemProps {
  item: ItemDetail
}

interface ItemPanelProps {
  item: ItemDetail
  onDeleted: () => void
  /** Close the drawer as a link in it opens another page. */
  onLeave: () => void
}

/** View or edit mode for one item, and the delete dialog. */
function ItemPanel({ item, onDeleted, onLeave }: ItemPanelProps) {
  const [editing, setEditing] = useState(false)
  const [confirmingDelete, setConfirmingDelete] = useState(false)

  if (editing) return <ItemEditForm item={item} onDone={() => setEditing(false)} />
  return (
    <>
      <ItemView
        item={item}
        onEdit={() => setEditing(true)}
        onDelete={() => setConfirmingDelete(true)}
        onLeave={onLeave}
      />
      <DeleteItemDialog
        item={item}
        open={confirmingDelete}
        onOpenChange={setConfirmingDelete}
        onDeleted={onDeleted}
      />
    </>
  )
}

interface ItemViewProps {
  item: ItemDetail
  onEdit: () => void
  onDelete: () => void
  onLeave: () => void
}

function ItemView({ item, onEdit, onDelete, onLeave }: ItemViewProps) {
  const isUpload = isUploadType(item.item_type.name)
  return (
    <>
      <ItemHeader item={item} />
      <div className="flex flex-wrap items-center gap-1 px-6 py-3">
        <FavoriteAction item={item} />
        <PinAction item={item} />
        {isUpload ? (
          <DownloadAction itemId={item.id} />
        ) : (
          <CopyAction text={item.content || item.url || item.title} />
        )}
        <Button variant="ghost" size="sm" onClick={onEdit}>
          <Pencil className="size-4" aria-hidden="true" />
          Edit
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="ml-auto text-muted-foreground hover:text-destructive"
          onClick={onDelete}
        >
          <Trash2 className="size-4" aria-hidden="true" />
          Delete
        </Button>
      </div>
      <Separator />
      <div className="space-y-6 p-6">
        {item.description && (
          <Section title="Description">
            <p className="text-base">{item.description}</p>
          </Section>
        )}
        {isUpload && (
          <Section title={typeLabel(item.item_type.name)}>
            <UploadSection item={item} />
          </Section>
        )}
        {item.content && (
          <Section title="Content">
            <ItemContent item={item} />
          </Section>
        )}
        {item.url && (
          <Section title="URL">
            <a
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="break-all text-base text-blue-400 hover:underline"
            >
              {item.url}
            </a>
          </Section>
        )}
        {item.tags.length > 0 && (
          <Section title="Tags" icon={Tag}>
            <BadgeList names={item.tags} />
          </Section>
        )}
        {item.collections.length > 0 && (
          <Section title="Collections" icon={FolderOpen}>
            <ul className="flex flex-wrap gap-1.5">
              {item.collections.map((collection) => (
                <li key={collection.id}>
                  <Badge variant="secondary" asChild>
                    <Link to={`/collections/${collection.id}`} onClick={onLeave} className="hover:bg-secondary/70">
                      {collection.name}
                    </Link>
                  </Badge>
                </li>
              ))}
            </ul>
          </Section>
        )}
        <Section title="Details" icon={Calendar}>
          <dl className="space-y-1.5 text-sm">
            <DetailRow label="Created" value={formatLongDate(item.created_at)} />
            <DetailRow label="Updated" value={formatLongDate(item.updated_at)} />
          </dl>
        </Section>
      </div>
    </>
  )
}

function ItemHeader({ item }: ItemProps) {
  const color = item.item_type.color
  return (
    <SheetHeader className="p-6 pr-12 pb-0">
      <div className="flex items-center gap-3">
        <div
          className="flex size-10 shrink-0 items-center justify-center rounded-full"
          style={{ backgroundColor: `${color}20` }}
        >
          {createElement(getItemTypeIcon(item.item_type.icon), {
            className: 'size-5',
            style: { color },
            'aria-hidden': true,
          })}
        </div>
        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-2">
            <SheetTitle className="truncate text-lg">{item.title}</SheetTitle>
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
          <div className="flex flex-wrap gap-1.5">
            <Badge variant="secondary">{typePluralLabel(item.item_type.name)}</Badge>
            {item.language && <Badge variant="outline">{item.language}</Badge>}
            {item.expires_at && <ExpiryBadge expiresAt={item.expires_at} />}
          </div>
        </div>
      </div>
      <SheetDescription className="sr-only">Details for {item.title}</SheetDescription>
    </SheetHeader>
  )
}

function FavoriteAction({ item }: ItemProps) {
  const toggle = useToggleItemFavorite(item.id)
  return (
    <ToggleAction
      label="Favorite"
      icon={Star}
      pressed={item.is_favorite}
      onClassName="text-yellow-500 [&_svg]:fill-yellow-500"
      onToggle={() =>
        toggle.mutate(undefined, {
          onSuccess: (on) => toast.success(on ? 'Added to favorites' : 'Removed from favorites'),
          onError: (error) =>
            toast.error(toFormErrors(error).general ?? 'The favorite could not be changed.'),
        })
      }
    />
  )
}

function PinAction({ item }: ItemProps) {
  const toggle = useToggleItemPin(item.id)
  return (
    <ToggleAction
      label="Pin"
      icon={Pin}
      pressed={item.is_pinned}
      onClassName="text-blue-400 [&_svg]:fill-blue-400"
      onToggle={() =>
        toggle.mutate(undefined, {
          onSuccess: (on) => toast.success(on ? 'Item pinned' : 'Item unpinned'),
          onError: (error) =>
            toast.error(toFormErrors(error).general ?? 'The pin could not be changed.'),
        })
      }
    />
  )
}

interface ToggleActionProps {
  label: string
  icon: ComponentType<{ className?: string; 'aria-hidden'?: boolean }>
  pressed: boolean
  /** Classes for the "on" look (a filled, coloured icon). */
  onClassName: string
  onToggle: () => void
}

/** A drawer button that stays pressed while its flag is on. It never disables,
 * since the change shows at once (optimistic) and clicks queue up. */
function ToggleAction({ label, icon: Icon, pressed, onClassName, onToggle }: ToggleActionProps) {
  return (
    <Button
      variant="ghost"
      size="sm"
      aria-pressed={pressed}
      className={cn(pressed && onClassName)}
      onClick={onToggle}
    >
      <Icon className="size-4" aria-hidden={true} />
      {label}
    </Button>
  )
}

interface CopyActionProps {
  text: string
}

function CopyAction({ text }: CopyActionProps) {
  const { copied, copy } = useCopy()
  return (
    <Button variant="ghost" size="sm" onClick={() => copy(text)}>
      {copied ? (
        <Check className="size-4 text-green-500" aria-hidden="true" />
      ) : (
        <Copy className="size-4" aria-hidden="true" />
      )}
      {copied ? 'Copied' : 'Copy'}
    </Button>
  )
}

interface DownloadActionProps {
  itemId: string
}

/** A plain link: the browser does the download, with the name the server sends. */
function DownloadAction({ itemId }: DownloadActionProps) {
  return (
    <Button variant="ghost" size="sm" asChild>
      <a href={downloadUrl(itemId)} download>
        <Download className="size-4" aria-hidden="true" />
        Download
      </a>
    </Button>
  )
}

function ItemContent({ item }: ItemProps) {
  if (CODE_TYPES.has(item.item_type.name)) {
    return <CodeEditor value={item.content} language={item.language} readOnly ariaLabel={`${item.title} code`} />
  }
  return (
    <div className="overflow-hidden rounded-lg border border-border bg-[#1e1e1e]">
      <EditorHeader label="Markdown" copyText={item.content} />
      <div className="editor-scrollbar max-h-[400px] overflow-y-auto p-4">
        <LazyMarkdownView content={item.content} />
      </div>
    </div>
  )
}

interface SectionProps {
  title: string
  icon?: typeof Tag
  children: ReactNode
}

function Section({ title, icon, children }: SectionProps) {
  return (
    <section>
      <h3 className="mb-2 flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
        {icon && createElement(icon, { className: 'size-3.5', 'aria-hidden': true })}
        {title}
      </h3>
      {children}
    </section>
  )
}

interface BadgeListProps {
  names: string[]
}

function BadgeList({ names }: BadgeListProps) {
  return (
    <ul className="flex flex-wrap gap-1.5">
      {names.map((name) => (
        <li key={name}>
          <Badge variant="secondary">{name}</Badge>
        </li>
      ))}
    </ul>
  )
}

interface DetailRowProps {
  label: string
  value: string
}

function DetailRow({ label, value }: DetailRowProps) {
  return (
    <div className="flex justify-between">
      <dt className="text-muted-foreground">{label}</dt>
      <dd>{value}</dd>
    </div>
  )
}
