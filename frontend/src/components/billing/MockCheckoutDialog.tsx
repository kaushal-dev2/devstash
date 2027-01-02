import { FlaskConical, Loader2 } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'

import { ApiError } from '@/api/client'
import { FormAlert } from '@/components/auth/FormFields'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useMockPay, useVerifyPayment } from '@/hooks/useCheckout'
import { toFormErrors } from '@/lib/formErrors'
import { formatPaise } from '@/lib/format'
import type { MockPayInput, Order, VerifyInput } from '@/types/plan'

interface MockCheckoutDialogProps {
  order: Order
  onClose: () => void
  /** Start again with a new order, since a failed one is finished. */
  onTryAgain: () => void
  /** Whether that new order is being made. */
  retrying: boolean
  /** Why that new order was refused. */
  retryError?: string
}

/** Stands in for a real checkout: the user picks how the payment goes. */
export function MockCheckoutDialog({
  order,
  onClose,
  onTryAgain,
  retrying,
  retryError,
}: MockCheckoutDialogProps) {
  const mockPay = useMockPay()
  const verifyPayment = useVerifyPayment()
  // A payment that was made; kept so a lost answer can be checked, not paid again.
  const [payment, setPayment] = useState<VerifyInput | null>(null)
  const [finished, setFinished] = useState(false)
  const [message, setMessage] = useState<string>()
  const busy = mockPay.isPending || verifyPayment.isPending || retrying

  function handleError(error: unknown) {
    setMessage(errorText(error))
    // The server refused this order for good; anything else is worth another go.
    if (error instanceof ApiError && (error.status === 400 || error.status === 404)) setFinished(true)
  }

  async function verify(input: VerifyInput) {
    setMessage(undefined)
    try {
      await verifyPayment.mutateAsync(input)
      toast.success('You have Pro')
      onClose()
    } catch (error) {
      handleError(error)
    }
  }

  async function pay(outcome: MockPayInput['outcome']) {
    setMessage(undefined)
    try {
      const { payment_id, signature } = await mockPay.mutateAsync({ order_id: order.order_id, outcome })
      if (payment_id === null || signature === null) {
        setMessage('The payment failed. Nothing was charged.')
        setFinished(true)
        return
      }
      const paid = { order_id: order.order_id, payment_id, signature }
      setPayment(paid)
      await verify(paid)
    } catch (error) {
      handleError(error)
    }
  }

  return (
    <Dialog open onOpenChange={(isOpen) => !isOpen && !busy && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Upgrade to Pro</DialogTitle>
          <DialogDescription>
            One year of Pro for {formatPaise(order.amount_paise, order.currency)}.
          </DialogDescription>
        </DialogHeader>
        <p className="flex items-start gap-2 rounded-md border border-yellow-500/30 bg-yellow-500/10 p-3 text-sm">
          <FlaskConical className="mt-0.5 size-4 shrink-0 text-yellow-500" aria-hidden="true" />
          <span>
            <strong className="font-medium">This is a simulation.</strong> No money moves, and you
            don&apos;t need a card. Choose how the payment goes.
          </span>
        </p>
        <FormAlert message={retryError ?? message} />
        {busy && (
          <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            {verifyPayment.isPending ? 'Checking the payment…' : 'Working…'}
          </p>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={busy}>
            {payment || finished ? 'Close' : 'Cancel'}
          </Button>
          {finished && (
            <Button onClick={onTryAgain} disabled={busy}>
              Try again
            </Button>
          )}
          {!finished && payment && (
            <Button onClick={() => void verify(payment)} disabled={busy}>
              Check again
            </Button>
          )}
          {!finished && !payment && (
            <>
              <Button variant="outline" onClick={() => void pay('failure')} disabled={busy}>
                Simulate failure
              </Button>
              <Button onClick={() => void pay('success')} disabled={busy}>
                Simulate success
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** One line for any error: these requests have no form fields to show errors under. */
function errorText(error: unknown): string | undefined {
  const { fields, general } = toFormErrors(error)
  return general ?? Object.values(fields)[0]?.[0]
}
