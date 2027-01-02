import { act, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { apiGet } from '@/api/client'
import { TopBar } from '@/components/layout/TopBar'
import { MOCK_ME, MOCK_PRO_ME } from '@/test/planMocks'
import { renderWithQueryClient } from '@/test/utils'

vi.mock('@/api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/api/client')>()),
  apiGet: vi.fn(),
}))

afterEach(() => {
  vi.mocked(apiGet).mockReset()
})

async function renderTopBar() {
  await act(async () => {
    renderWithQueryClient(
      <MemoryRouter>
        <TopBar />
      </MemoryRouter>,
    )
  })
}

describe('TopBar', () => {
  it('links a free user to the upgrade page', async () => {
    vi.mocked(apiGet).mockResolvedValue(MOCK_ME)
    await renderTopBar()

    expect(await screen.findByRole('link', { name: 'Upgrade' })).toHaveAttribute('href', '/upgrade')
  })

  it('has no upgrade link for a Pro user', async () => {
    vi.mocked(apiGet).mockResolvedValue(MOCK_PRO_ME)
    await renderTopBar()

    expect(apiGet).toHaveBeenCalledWith('/api/me/')
    expect(screen.queryByRole('link', { name: 'Upgrade' })).not.toBeInTheDocument()
  })

  it('has no upgrade link until the plan is known', async () => {
    vi.mocked(apiGet).mockReturnValue(new Promise(() => {}))
    await renderTopBar()

    expect(screen.queryByRole('link', { name: 'Upgrade' })).not.toBeInTheDocument()
  })
})
