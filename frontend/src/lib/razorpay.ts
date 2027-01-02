// Razorpay's own checkout window. Its script comes from their server and is loaded
// only when someone continues to payment, never on other pages.

const SCRIPT_URL = 'https://checkout.razorpay.com/v1/checkout.js'

export interface RazorpaySuccess {
  razorpay_payment_id: string
  razorpay_order_id: string
  razorpay_signature: string
}

/** The options we use. No `prefill`: we send Razorpay no name, email or phone. */
export interface RazorpayOptions {
  key: string
  order_id: string
  name: string
  description: string
  handler: (payment: RazorpaySuccess) => void
  modal: { ondismiss: () => void }
}

interface RazorpayWindow {
  open: () => void
  on: (event: 'payment.failed', listener: () => void) => void
}

export type RazorpayConstructor = new (options: RazorpayOptions) => RazorpayWindow

declare global {
  interface Window {
    Razorpay?: RazorpayConstructor
  }
}

/** Load the script once. Rejects if it's blocked or offline; calling again retries. */
export function loadRazorpay(): Promise<RazorpayConstructor> {
  if (window.Razorpay) return Promise.resolve(window.Razorpay)
  return new Promise((resolve, reject) => {
    const script = document.createElement('script')
    const fail = () => {
      script.remove()
      reject(new Error("Razorpay's script could not be loaded"))
    }
    script.src = SCRIPT_URL
    script.onload = () => (window.Razorpay ? resolve(window.Razorpay) : fail())
    script.onerror = fail
    document.head.append(script)
  })
}
