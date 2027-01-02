import type { Order } from '@/types/plan'

/** What UpgradeButton gives whichever checkout dialog fits the order's provider. */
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
