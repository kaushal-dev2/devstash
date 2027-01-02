// Adapted from DevStash by Brad Traversy, MIT License.

const DAY_MS = 24 * 60 * 60 * 1000

/**
 * A date as relative time: "Today", "Yesterday", "3 days ago", "2 weeks ago",
 * then a short date ("15 Jan"), with the year once it's over a year old.
 * Days are 24-hour blocks counted back from now, as in DevStash.
 */
export function formatRelativeDate(date: Date | string): string {
  const dateObj = typeof date === 'string' ? new Date(date) : date
  const diffDays = Math.floor(Math.abs(Date.now() - dateObj.getTime()) / DAY_MS)

  if (diffDays === 0) return 'Today'
  if (diffDays === 1) return 'Yesterday'
  if (diffDays < 7) return `${diffDays} days ago`
  const weeks = Math.floor(diffDays / 7)
  if (diffDays < 30) return `${weeks} ${weeks === 1 ? 'week' : 'weeks'} ago`

  // Indian English: "15 Jan", not "Jan 15".
  return dateObj.toLocaleDateString('en-IN', {
    month: 'short',
    day: 'numeric',
    year: diffDays > 365 ? 'numeric' : undefined,
  })
}

/** An amount in paise as money: "₹1,000", or "₹499.50" when it has paise. */
export function formatPaise(paise: number, currency = 'INR'): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    minimumFractionDigits: paise % 100 === 0 ? 0 : 2,
  }).format(paise / 100)
}

/** A full date for item details: "15 January 2026" (Indian English). */
export function formatLongDate(date: Date | string): string {
  const dateObj = typeof date === 'string' ? new Date(date) : date
  return dateObj.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })
}
