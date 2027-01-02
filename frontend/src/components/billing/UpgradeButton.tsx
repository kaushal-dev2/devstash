import { Loader2 } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'

import { ApiError } from '@/api/client'
import { MockCheckoutDialog } from '@/components/billing/MockCheckoutDialog'
import { RazorpayCheckoutDialog } from '@/components/billing/RazorpayCheckoutDialog'
import { Button } from '@/components/ui/button'
import { useCreateOrder } from '@/hooks/useCheckout'
import { toFormErrors } from '@/lib/formErrors'
import { formatPaise } from '@/lib/format'
import type { Order, Plan } from '@/types/plan'

interface UpgradeButtonProps {
  plan: Plan
}

/** Opens an order, then the checkout for it. */
export function UpgradeButton({ plan }: UpgradeButtonProps) {
  const createOrder = useCreateOrder()
  const [order, setOrder] = useState<Order | null>(null)

  const CheckoutDialog = order?.provider === 'razorpay' ? RazorpayCheckoutDialog : MockCheckoutDialog

  function startOrder() {
    createOrder.mutate(undefined, {
      onSuccess: setOrder,
      // With the checkout open (Try again), the dialog shows the error instead.
      onError: (error) => {
        if (!order) toast.error(orderErrorText(error))
      },
    })
  }

  return (
    <>
      <Button className="w-full" onClick={startOrder} disabled={createOrder.isPending}>
        {createOrder.isPending && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
        Upgrade to Pro, {formatPaise(plan.price_paise, plan.currency)}
      </Button>
      {order && (
        // Keyed by the order, so a new one starts the dialog afresh.
        <CheckoutDialog
          key={order.order_id}
          order={order}
          onClose={() => setOrder(null)}
          onTryAgain={startOrder}
          retrying={createOrder.isPending}
          retryError={createOrder.error ? orderErrorText(createOrder.error) : undefined}
        />
      )}
    </>
  )
}

/** The order limit is hourly, so the general "wait a minute" would be wrong here. */
function orderErrorText(error: unknown): string {
  if (error instanceof ApiError && error.status === 429) {
    return "You've reached the hourly order limit. Try again later."
  }
  return toFormErrors(error).general ?? 'The checkout could not be opened.'
}
