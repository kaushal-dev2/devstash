import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { toast } from 'sonner'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { ApiError, apiGet, apiPost } from '@/api/client'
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

const PAYMENT = { payment_id: 'pay_1', signature: 'signed' }
const FAILED = { payment_id: null, signature: null }
const OFFLINE = new ApiError('x', { status: 0, code: 'network_error' })

type Answer = object | ApiError

/** Answers each endpoint's calls in turn; orders are order_1, order_2, … by default. */
function mockPosts(answers: { orders?: Answer[]; pay?: Answer[]; verify?: Answer[] }) {
  let orders = 0
  vi.mocked(apiPost).mockImplementation(((path: string) => {
    let answer: Answer | undefined
    if (path === '/api/billing/orders/') {
      orders += 1
      answer = answers.orders?.shift() ?? {
        provider: 'mock',
        order_id: `order_${orders}`,
        amount_paise: 100_000,
        currency: 'INR',
        key_id: null,
      }
    } else {
      answer = (path === '/api/billing/verify/' ? answers.verify : answers.pay)?.shift()
    }
    if (!answer) return new Promise(() => {})
    return answer instanceof ApiError ? Promise.reject(answer) : Promise.resolve(answer)
  }) as typeof apiPost)
}

function callsTo(path: string) {
  return vi.mocked(apiPost).mock.calls.filter(([called]) => called === path)
}

// The whole page, so the tests also see the plan change once the payment is verified.
async function openCheckout() {
  renderWithQueryClient(<UpgradePage />)
  fireEvent.click(await screen.findByRole('button', { name: 'Upgrade to Pro, ₹1,000' }))
  return screen.findByRole('dialog', { name: 'Upgrade to Pro' })
}

async function press(name: string) {
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name }))
  })
}

beforeEach(() => {
  mockApiGetByPath()
})

afterEach(() => {
  vi.mocked(apiGet).mockReset()
  vi.mocked(apiPost).mockReset()
  vi.mocked(toast.success).mockReset()
  vi.mocked(toast.error).mockReset()
})

describe('UpgradeButton', () => {
  it('opens an order and says that no money moves', async () => {
    mockPosts({})

    const dialog = await openCheckout()

    expect(apiPost).toHaveBeenCalledWith('/api/billing/orders/')
    expect(within(dialog).getByText('One year of Pro for ₹1,000.')).toBeInTheDocument()
    expect(within(dialog).getByText('This is a simulation.')).toBeInTheDocument()
  })

  it.each([
    [429, undefined, "You've reached the hourly order limit. Try again later."],
    [403, 'already_pro', 'You already have Pro.'],
  ])('shows why an order was refused (%i)', async (status, code, text) => {
    mockPosts({ orders: [new ApiError('x', { status, code, detail: 'You already have Pro.' })] })
    renderWithQueryClient(<UpgradePage />)

    fireEvent.click(await screen.findByRole('button', { name: /^Upgrade to Pro/ }))

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith(text))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    // Already Pro means this page is out of date, so the plan is asked for again.
    const asked = vi.mocked(apiGet).mock.calls.filter(([path]) => path === '/api/me/')
    expect(asked).toHaveLength(code ? 2 : 1)
  })
})

describe('MockCheckoutDialog', () => {
  it('pays, verifies and shows the new plan', async () => {
    mockPosts({ pay: [PAYMENT], verify: [MOCK_PRO_ME] })
    await openCheckout()

    await press('Simulate success')

    expect(await screen.findByText('You have Pro until 2 January 2028')).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(toast.success).toHaveBeenCalledWith('You have Pro')
    expect(apiPost).toHaveBeenCalledWith('/api/billing/mock/pay/', {
      order_id: 'order_1',
      outcome: 'success',
    })
    expect(apiPost).toHaveBeenCalledWith('/api/billing/verify/', {
      order_id: 'order_1',
      ...PAYMENT,
    })
  })

  it('says a payment failed, then tries again with a new order', async () => {
    mockPosts({ pay: [FAILED, PAYMENT], verify: [MOCK_PRO_ME] })
    await openCheckout()

    await press('Simulate failure')

    expect(await screen.findByRole('alert')).toHaveTextContent('Nothing was charged.')
    expect(callsTo('/api/billing/verify/')).toHaveLength(0)

    await press('Try again')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    await press('Simulate success')

    expect(await screen.findByText(/^You have Pro until/)).toBeInTheDocument()
    expect(callsTo('/api/billing/verify/')[0][1]).toMatchObject({ order_id: 'order_2' })
  })

  it('shows in the dialog why trying again was refused', async () => {
    const order = { provider: 'mock', order_id: 'order_1', amount_paise: 100_000, currency: 'INR' }
    mockPosts({ orders: [order, new ApiError('x', { status: 429 })], pay: [FAILED] })
    await openCheckout()

    await press('Simulate failure')
    await press('Try again')

    expect(await screen.findByText(/hourly order limit/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Try again' })).toBeEnabled()
    expect(toast.error).not.toHaveBeenCalled()
  })

  it('shows Pro when it was granted but the answer was lost', async () => {
    mockPosts({ pay: [PAYMENT], verify: [OFFLINE] })
    await openCheckout()
    vi.mocked(apiGet).mockImplementation((() => Promise.resolve(MOCK_PRO_ME)) as typeof apiGet)

    await press('Simulate success')

    expect(await screen.findByText(/^You have Pro until/)).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('checks the same payment again when the answer is lost', async () => {
    mockPosts({ pay: [PAYMENT], verify: [OFFLINE, MOCK_PRO_ME] })
    await openCheckout()

    await press('Simulate success')
    expect(await screen.findByRole('alert')).toHaveTextContent("Can't reach the server.")
    expect(screen.queryByRole('button', { name: 'Simulate success' })).not.toBeInTheDocument()
    await press('Check again')

    expect(await screen.findByText(/^You have Pro until/)).toBeInTheDocument()
    expect(callsTo('/api/billing/mock/pay/')).toHaveLength(1)
    const [first, second] = callsTo('/api/billing/verify/')
    expect(second).toEqual(first)
  })

  it('offers a new order when the server refuses the payment', async () => {
    const refused = new ApiError('x', {
      status: 400,
      fieldErrors: { signature: ['This payment could not be verified.'] },
    })
    mockPosts({ pay: [PAYMENT], verify: [refused] })
    await openCheckout()

    await press('Simulate success')

    expect(await screen.findByRole('alert')).toHaveTextContent('could not be verified')
    expect(screen.getByRole('button', { name: 'Try again' })).toBeEnabled()
    expect(toast.success).not.toHaveBeenCalled()
  })

  it('disables the buttons and stays open while it works', async () => {
    mockPosts({ pay: [PAYMENT] })
    const dialog = await openCheckout()

    await press('Simulate success')

    expect(await screen.findByRole('status')).toHaveTextContent('Checking the payment…')
    expect(screen.getByRole('button', { name: 'Check again' })).toBeDisabled()
    fireEvent.keyDown(dialog, { key: 'Escape' })
    expect(dialog).toBeInTheDocument()
  })

  it('cancels without paying', async () => {
    mockPosts({})
    await openCheckout()

    await press('Cancel')

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(callsTo('/api/billing/mock/pay/')).toHaveLength(0)
  })
})
