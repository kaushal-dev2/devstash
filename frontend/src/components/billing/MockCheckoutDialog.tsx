import { Loader2 } from 'lucide-react'
import { useState } from 'react'

import { FormAlert } from '@/components/auth/FormFields'
import { CheckoutNotice } from '@/components/billing/CheckoutNotice'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useConfirmPayment, useMockPay } from '@/hooks/useCheckout'
import { formatPaise } from '@/lib/format'
import type { MockPayInput, Order } from '@/types/plan'

export interface CheckoutDialogProps {
  order: Order
  onClose: () => void
  /** Start again with a new order, since this one is finished. */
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
}: CheckoutDialogProps) {
  const mockPay = useMockPay()
  const { payment, refused, message, setMessage, fail, confirm, checking } = useConfirmPayment(onClose)
  const [failed, setFailed] = useState(false)
  const finished = failed || refused
  const busy = mockPay.isPending || checking || retrying

  async function pay(outcome: MockPayInput['outcome']) {
    setMessage(undefined)
    try {
      const { payment_id, signature } = await mockPay.mutateAsync({ order_id: order.order_id, outcome })
      if (payment_id === null || signature === null) {
        setMessage('The payment failed. Nothing was charged.')
        setFailed(true)
        return
      }
      await confirm({ order_id: order.order_id, payment_id, signature })
    } catch (error) {
      fail(error)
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
        <CheckoutNotice title="This is a simulation.">
          No money moves, and you don&apos;t need a card. Choose how the payment goes.
        </CheckoutNotice>
        <FormAlert message={retryError ?? message} />
        {busy && (
          <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            {checking ? 'Checking the payment…' : 'Working…'}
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
            <Button onClick={() => void confirm(payment)} disabled={busy}>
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
