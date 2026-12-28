import { screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { ApiError, apiGet } from '@/api/client'
import { ApiStatus } from '@/components/health/ApiStatus'
import { renderWithQueryClient } from '@/test/utils'

vi.mock('@/api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/api/client')>()),
  apiGet: vi.fn(),
}))

const apiGetMock = vi.mocked(apiGet)

afterEach(() => {
  apiGetMock.mockReset()
})

async function expectStatus(text: string): Promise<void> {
  await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent(text))
}

describe('ApiStatus', () => {
  it('shows "Checking the API…" while the request is pending', () => {
    apiGetMock.mockReturnValue(new Promise(() => {}))

    renderWithQueryClient(<ApiStatus />)

    expect(screen.getByRole('status')).toHaveTextContent('Checking the API…')
  })

  it('shows "API: ok" when the API is healthy', async () => {
    apiGetMock.mockResolvedValue({ status: 'ok', database: 'ok' })

    renderWithQueryClient(<ApiStatus />)

    await expectStatus('API: ok')
  })

  it('shows "API: database unreachable" for a 503 from the health check', async () => {
    apiGetMock.mockRejectedValue(
      new ApiError('Service unavailable', {
        status: 503,
        data: { status: 'error', database: 'unreachable' },
      }),
    )

    renderWithQueryClient(<ApiStatus />)

    await expectStatus('API: database unreachable')
  })

  it('shows "API: can\'t reach the server" when Django is down', async () => {
    apiGetMock.mockRejectedValue(
      new ApiError("Can't reach the server", { status: 0, code: 'network_error' }),
    )

    renderWithQueryClient(<ApiStatus />)

    await expectStatus("API: can't reach the server")
  })
})
