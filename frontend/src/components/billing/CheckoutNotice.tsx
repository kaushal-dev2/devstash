import { FlaskConical } from 'lucide-react'
import type { ReactNode } from 'react'

interface CheckoutNoticeProps {
  title: string
  children: ReactNode
}

/** Says, in every checkout, that no money moves. */
export function CheckoutNotice({ title, children }: CheckoutNoticeProps) {
  return (
    <p className="flex items-start gap-2 rounded-md border border-yellow-500/30 bg-yellow-500/10 p-3 text-sm">
      <FlaskConical className="mt-0.5 size-4 shrink-0 text-yellow-500" aria-hidden="true" />
      <span>
        <strong className="font-medium">{title}</strong> {children}
      </span>
    </p>
  )
}
