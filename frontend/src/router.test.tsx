import { fireEvent, screen } from '@testing-library/react'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { apiGet } from '@/api/client'
import { routes } from '@/router'
import { mockApiGetByPath, NO_SESSION, SESSION_URL } from '@/test/apiMocks'
import { renderWithQueryClient } from '@/test/utils'

vi.mock('@/api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/api/client')>()),
  apiGet: vi.fn(),
}))

const apiGetMock = vi.mocked(apiGet)

afterEach(() => {
  apiGetMock.mockReset()
})

function renderAt(path: string): void {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  renderWithQueryClient(<RouterProvider router={router} />)
}

describe('routes', () => {
  it('shows the home page with the API status at /', async () => {
    mockApiGetByPath()

    renderAt('/')

    expect(screen.getByRole('heading', { name: 'DevStash' })).toBeInTheDocument()
    expect(await screen.findByText('API: ok')).toBeInTheDocument()
  })

  it('opens the dashboard from the home page link', async () => {
    mockApiGetByPath()
    renderAt('/')

    fireEvent.click(screen.getByRole('link', { name: 'Go to dashboard' }))

    expect(await screen.findByRole('heading', { name: 'Dashboard' })).toBeInTheDocument()
  })

  it.each(['/dashboard', '/favorites'])(
    'sends a signed-out visitor from %s to sign in',
    async (path) => {
      mockApiGetByPath({ [SESSION_URL]: NO_SESSION })

      renderAt(path)

      expect(
        await screen.findByRole('heading', { name: 'Sign in to DevStash' }),
      ).toBeInTheDocument()
      expect(screen.getByRole('link', { name: 'Create an account' })).toHaveAttribute(
        'href',
        `/register?next=${encodeURIComponent(path)}`,
      )
    },
  )

  it.each([
    ['/sign-in', 'Sign in to DevStash'],
    ['/register', 'Create an account'],
    ['/verify-email/some-key', 'Confirm your email'],
    ['/forgot-password', 'Reset your password'],
    ['/reset-password/some-key', 'Choose a new password'],
  ])('shows the %s page when signed out', async (path, heading) => {
    mockApiGetByPath({ [SESSION_URL]: NO_SESSION })

    renderAt(path)

    expect(await screen.findByRole('heading', { name: heading })).toBeInTheDocument()
  })

  it('shows "Page not found" for an unknown path', () => {
    renderAt('/no-such-page')

    expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Go home' })).toHaveAttribute('href', '/')
  })
})
