// Adapted from DevStash by Brad Traversy, MIT License.
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { cn } from '@/lib/utils'

interface UserAvatarProps {
  name?: string
  className?: string
}

// A name gives its initials ("John Doe" → "JD"); an email its first letter.
function getInitials(name: string | undefined): string {
  if (!name) return '?'
  if (name.includes('@')) return name[0].toUpperCase()
  return name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)
}

export function UserAvatar({ name, className }: UserAvatarProps) {
  return (
    <Avatar className={cn('size-8', className)}>
      <AvatarFallback className="bg-primary text-xs text-primary-foreground">
        {getInitials(name)}
      </AvatarFallback>
    </Avatar>
  )
}
