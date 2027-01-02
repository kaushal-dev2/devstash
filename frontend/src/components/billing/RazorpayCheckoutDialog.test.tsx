import { act, fireEvent, screen, within } from '@testing-library/react'
import { toast } from 'sonner'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { ApiError, apiGet, apiPost } from '@/api/client'
import type { RazorpayOptions } from '@/lib/razorpay'
import { UpgradePage } from '@/pages/UpgradePage'
import { mockApiGetByPath } from '@/test/apiMocks'
import { MOCK_PRO_ME } from '@/test/planMocks'
import { renderWithQueryClient } from '@/test/utils'

vi.mock('@/api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/api/client')>()),
  apiGet: vi.fn(),
  apiPost: vi.fn(),
}))

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

const SCRIPT = 'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
const ORDER = {
  provider: 'razorpay',
  order_id: 'order_rzp_1',
  amount_paise: 100_000,
  currency: 'INR',
  key_id: 'rzp_test_madeup',
}
const PAID = {
  razorpay_payment_id: 'pay_1',
  razorpay_order_id: 'order_rzp_1',
  razorpay_signature: 'signed',
}
const PENDING = new ApiError('x', {
  status: 409,
  code: 'payment_pending',
  detail: 'Your payment is still being confirmed. Check again in a moment.',
})

/** Every window our code opened, with its options and its `payment.failed` listener. */
let windows: { options: RazorpayOptions; failPayment: () => void }[]

class FakeRazorpay {
  private entry: (typeof windows)[number]
  constructor(options: RazorpayOptions) {
    this.entry = { options, failPayment: () => {} }
  }
  on(_event: string, listener: () => void) {
    this.entry.failPayment = listener
  }
  open() {
    windows.push(this.entry)
  }
}

function mockPosts(verify: (object | ApiError)[] = []) {
  vi.mocked(apiPost).mockImplementation(((path: string) => {
    const answer = path === '/api/billing/orders/' ? ORDER : verify.shift()
    if (!answer) return new Promise(() => {})
    return answer instanceof ApiError ? Promise.reject(answer) : Promise.resolve(answer)
  }) as typeof apiPost)
}

function callsTo(path: string) {
  return vi.mocked(apiPost).mock.calls.filter(([called]) => called === path)
}

async function press(name: string) {
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name }))
  })
}

async function openDialog() {
  renderWithQueryClient(<UpgradePage />)
  fireEvent.click(await screen.findByRole('button', { name: 'Upgrade to Pro, ₹1,000' }))
  return screen.findByRole('dialog', { name: 'Upgrade to Pro' })
}

beforeEach(() => {
  windows = []
  window.Razorpay = FakeRazorpay
  mockApiGetByPath()
})

afterEach(() => {
  delete window.Razorpay
  document.querySelectorAll(SCRIPT).forEach((script) => script.remove())
  vi.mocked(apiGet).mockReset()
  vi.mocked(apiPost).mockReset()
  vi.mocked(toast.success).mockReset()
  vi.mocked(toast.error).mockReset()
})

describe('RazorpayCheckoutDialog', () => {
  it('explains test mode before anything of Razorpay is loaded', async () => {
    delete window.Razorpay
    mockPosts()

    const dialog = await openDialog()

    expect(within(dialog).getByText('This is test mode.')).toBeInTheDocument()
    expect(within(dialog).getByText('4100 2800 0000 1007')).toBeInTheDocument()
    expect(within(dialog).getByText(/^Made up/)).toBeInTheDocument()
    expect(document.querySelector(SCRIPT)).toBeNull()
  })

  it('opens their window with the order and nothing about the user', async () => {
    mockPosts()
    await openDialog()

    await press('Continue to Razorpay')

    expect(windows).toHaveLength(1)
    const { options } = windows[0]
    expect(options).toMatchObject({ key: 'rzp_test_madeup', order_id: 'order_rzp_1' })
    expect(Object.keys(options).sort()).toEqual(
      ['description', 'handler', 'key', 'modal', 'name', 'order_id'].sort(),
    )
    // Ours would block clicks in theirs.
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('has a payment checked and shows the new plan', async () => {
    mockPosts([MOCK_PRO_ME])
    await openDialog()
    await press('Continue to Razorpay')

    await act(async () => windows[0].options.handler(PAID))

    expect(await screen.findByText(/^You have Pro until/)).toBeInTheDocument()
    expect(toast.success).toHaveBeenCalledWith('You have Pro')
    expect(apiPost).toHaveBeenCalledWith('/api/billing/verify/', {
      order_id: 'order_rzp_1',
      payment_id: 'pay_1',
      signature: 'signed',
    })
  })

  it.each([
    [false, "The payment wasn't completed. If you did pay"],
    [true, 'The payment failed. If you did pay'],
  ])('comes back after a closed window (failed: %s) and reuses the order', async (failed, text) => {
    mockPosts()
    await openDialog()
    await press('Continue to Razorpay')

    await act(async () => {
      if (failed) windows[0].failPayment()
      windows[0].options.modal.ondismiss()
    })

    expect(screen.getByRole('alert')).toHaveTextContent(text)
    await press('Try again')
    expect(windows).toHaveLength(2)
    expect(windows[1].options.order_id).toBe('order_rzp_1')
    expect(callsTo('/api/billing/orders/')).toHaveLength(1)
    expect(callsTo('/api/billing/verify/')).toHaveLength(0)
  })

  it('shows Pro when a payment arrives after the window was closed', async () => {
    mockPosts()
    await openDialog()
    await press('Continue to Razorpay')
    vi.useFakeTimers()
    try {
      await act(async () => windows[0].options.modal.ondismiss())
      // The webhook grants Pro on the server; nothing tells the browser.
      vi.mocked(apiGet).mockResolvedValue(MOCK_PRO_ME)
      await act(async () => vi.advanceTimersByTimeAsync(5_100))
    } finally {
      vi.useRealTimers()
    }

    expect(await screen.findByText(/^You have Pro until/)).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('checks a pending payment again instead of paying twice', async () => {
    mockPosts([PENDING, MOCK_PRO_ME])
    await openDialog()
    await press('Continue to Razorpay')

    await act(async () => windows[0].options.handler(PAID))

    expect(await screen.findByRole('alert')).toHaveTextContent('still being confirmed')
    expect(screen.queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument()
    await press('Check again')
    expect(await screen.findByText(/^You have Pro until/)).toBeInTheDocument()
    expect(windows).toHaveLength(1)
  })

  it('starts a new order when the server refuses the payment', async () => {
    const refused = new ApiError('x', {
      status: 400,
      fieldErrors: { signature: ['This payment could not be verified.'] },
    })
    mockPosts([refused])
    await openDialog()
    await press('Continue to Razorpay')

    await act(async () => windows[0].options.handler(PAID))
    expect(await screen.findByRole('alert')).toHaveTextContent('could not be verified')
    await press('Try again')

    expect(callsTo('/api/billing/orders/')).toHaveLength(2)
  })

  it('says when their script is blocked, and can load it on the next try', async () => {
    delete window.Razorpay
    mockPosts()
    await openDialog()

    await press('Continue to Razorpay')
    expect(screen.getByRole('status')).toHaveTextContent('Working…')
    await act(async () => {
      document.querySelector(SCRIPT)?.dispatchEvent(new Event('error'))
    })
    expect(screen.getByRole('alert')).toHaveTextContent("couldn't be opened")

    await press('Try again')
    await act(async () => {
      window.Razorpay = FakeRazorpay
      document.querySelector(SCRIPT)?.dispatchEvent(new Event('load'))
    })
    expect(windows).toHaveLength(1)
    expect(document.querySelectorAll(SCRIPT)).toHaveLength(1)
  })
})
