import { screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { ApiError, apiGet } from '@/api/client'
import { UpgradePage } from '@/pages/UpgradePage'
import { mockApiGetByPath, mockApiGetPending } from '@/test/apiMocks'
import { MOCK_PLANS, MOCK_PRO_ME } from '@/test/planMocks'
import { renderWithQueryClient } from '@/test/utils'

vi.mock('@/api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/api/client')>()),
  apiGet: vi.fn(),
}))

beforeEach(() => {
  vi.mocked(apiGet).mockReset()
})

describe('UpgradePage', () => {
  it("shows a free user's usage and both plans, with a way to upgrade", async () => {
    mockApiGetByPath()
    renderWithQueryClient(<UpgradePage />)

    const free = await screen.findByRole('region', { name: 'Free' })
    expect(
      screen.getByText(
        "You're using 12 of 50 items and 3 of 3 collections. Files and images don't count.",
      ),
    ).toBeInTheDocument()
    expect(within(free).getByText('₹0')).toBeInTheDocument()
    expect(within(free).getByText('50 items')).toBeInTheDocument()
    expect(within(free).getByText('3 collections')).toBeInTheDocument()
    expect(within(free).getByText('Not included:')).toBeInTheDocument()
    expect(within(free).getByRole('button', { name: 'Current plan' })).toBeDisabled()

    const pro = screen.getByRole('region', { name: 'Pro' })
    expect(within(pro).getByText('₹1,000')).toBeInTheDocument()
    expect(within(pro).getByText('for a year')).toBeInTheDocument()
    expect(within(pro).getByText('Unlimited items')).toBeInTheDocument()
    expect(within(pro).getByRole('button', { name: 'Upgrade to Pro, ₹1,000' })).toBeEnabled()
  })

  it('takes prices and limits from the API', async () => {
    const plans = [{ ...MOCK_PLANS[0], item_limit: 7 }, { ...MOCK_PLANS[1], price_paise: 49_900 }]
    mockApiGetByPath()
    const fallback = vi.mocked(apiGet).getMockImplementation()!
    vi.mocked(apiGet).mockImplementation(((path: string) =>
      path === '/api/billing/plans/' ? Promise.resolve(plans) : fallback(path)) as typeof apiGet)
    renderWithQueryClient(<UpgradePage />)

    expect(await screen.findByText('7 items')).toBeInTheDocument()
    expect(screen.getByText('₹499')).toBeInTheDocument()
  })

  it('tells a Pro user until when, with no buttons', async () => {
    vi.mocked(apiGet).mockImplementation(((path: string) =>
      Promise.resolve(path === '/api/me/' ? MOCK_PRO_ME : MOCK_PLANS)) as typeof apiGet)
    renderWithQueryClient(<UpgradePage />)

    expect(await screen.findByText('You have Pro until 2 January 2028')).toBeInTheDocument()
    expect(screen.getByText(/You're using 60 items and 5 collections/)).toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('says when it is loading', () => {
    mockApiGetPending()
    renderWithQueryClient(<UpgradePage />)

    expect(screen.getByText('Loading plans…')).toBeInTheDocument()
  })

  it.each(['/api/me/', '/api/billing/plans/'])('shows an error when %s fails', async (path) => {
    mockApiGetByPath({ [path]: new ApiError('x', { status: 500 }) })
    renderWithQueryClient(<UpgradePage />)

    expect(await screen.findByRole('alert')).toHaveTextContent("Couldn't load the plans.")
    expect(screen.queryByText('Loading plans…')).not.toBeInTheDocument()
  })
})
