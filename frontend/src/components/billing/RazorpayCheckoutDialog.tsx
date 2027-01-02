import { Loader2 } from 'lucide-react'
import { useState } from 'react'

import { FormAlert } from '@/components/auth/FormFields'
import type { CheckoutDialogProps } from '@/components/billing/checkoutDialog'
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
import { useConfirmPayment } from '@/hooks/useCheckout'
import { useMe } from '@/hooks/useMe'
import { formatPaise } from '@/lib/format'
import { loadRazorpay } from '@/lib/razorpay'

/** From Razorpay's published test cards (docs/razorpay-plan.md, question 8). */
const TEST_CARD = '4100 2800 0000 1007'

const PLAN_CHECK_MS = 5_000

/** Explains test mode, then hands over to Razorpay's own window. */
export function RazorpayCheckoutDialog({
  order,
  onClose,
  onTryAgain,
  retrying,
  retryError,
}: CheckoutDialogProps) {
  const { payment, refused, message, setMessage, confirm, checking } = useConfirmPayment(onClose)
  const [loading, setLoading] = useState(false)
  const [windowOpen, setWindowOpen] = useState(false)
  // Someone can pay (by UPI, say) and close the window before it notices. Razorpay's
  // webhook still brings Pro, so watch for it; the page then replaces this dialog.
  const [mayHavePaid, setMayHavePaid] = useState(false)
  useMe({ refetchInterval: mayHavePaid && PLAN_CHECK_MS })
  const busy = loading || checking || retrying

  async function openWindow() {
    setMessage(undefined)
    setMayHavePaid(false)
    setLoading(true)
    try {
      const Razorpay = await loadRazorpay()
      let attemptFailed = false
      const checkout = new Razorpay({
        key: order.key_id ?? '',
        order_id: order.order_id,
        name: 'DevStash',
        description: 'One year of Pro (test mode)',
        handler: ({ razorpay_payment_id, razorpay_signature }) => {
          setWindowOpen(false)
          void confirm({
            order_id: order.order_id,
            payment_id: razorpay_payment_id,
            signature: razorpay_signature,
          })
        },
        modal: {
          ondismiss: () => {
            setWindowOpen(false)
            setMayHavePaid(true)
            setMessage(
              `${attemptFailed ? 'The payment failed' : "The payment wasn't completed"}. If you did pay, your plan updates in a moment.`,
            )
          },
        },
      })
      // Razorpay's window offers another try itself, so this only changes our wording.
      checkout.on('payment.failed', () => {
        attemptFailed = true
      })
      setWindowOpen(true)
      checkout.open()
    } catch {
      setWindowOpen(false)
      setMessage("Razorpay's window couldn't be opened. Check your connection or ad blocker.")
    } finally {
      setLoading(false)
    }
  }

  // An open dialog holds the focus and blocks clicks outside it, Razorpay's included.
  if (windowOpen) return null

  return (
    <Dialog open onOpenChange={(isOpen) => !isOpen && !busy && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Upgrade to Pro</DialogTitle>
          <DialogDescription>
            One year of Pro for {formatPaise(order.amount_paise, order.currency)}, paid through Razorpay.
          </DialogDescription>
        </DialogHeader>
        <CheckoutNotice title="This is test mode.">
          No money moves. Don&apos;t use a real card: use the test card below.
        </CheckoutNotice>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
          {/* Razorpay insists on a number, and nobody should have to give theirs. */}
          <dt className="text-muted-foreground">Mobile</dt>
          <dd>Made up, such as 90000 90000</dd>
          <dt className="text-muted-foreground">Card number</dt>
          <dd className="font-mono select-all">{TEST_CARD}</dd>
          <dt className="text-muted-foreground">Expiry and CVV</dt>
          <dd>Any future date, any 3 digits</dd>
          <dt className="text-muted-foreground">OTP</dt>
          <dd>Any 4 to 10 digits to pay, fewer to fail</dd>
        </dl>
        <FormAlert message={retryError ?? message} />
        {busy && (
          <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            {checking ? 'Checking the payment…' : 'Working…'}
          </p>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={busy}>
            {payment ? 'Close' : 'Cancel'}
          </Button>
          {refused && (
            <Button onClick={onTryAgain} disabled={busy}>
              Try again
            </Button>
          )}
          {!refused && payment && (
            <Button onClick={() => void confirm(payment)} disabled={busy}>
              Check again
            </Button>
          )}
          {!refused && !payment && (
            // The same order every time: Razorpay allows many attempts on one.
            <Button onClick={() => void openWindow()} disabled={busy}>
              {message ? 'Try again' : 'Continue to Razorpay'}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
