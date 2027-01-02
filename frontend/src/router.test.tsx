import { fireEvent, screen } from '@testing-library/react'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { apiGet } from '@/api/client'
import { routes } from '@/router'
import { mockApiGetByPath, mockApiGetPending, NO_SESSION, SESSION_URL } from '@/test/apiMocks'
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

    expect(screen.getByRole('heading', { name: /Stop Losing Your/ })).toBeInTheDocument()
    expect(await screen.findByText('API: ok')).toBeInTheDocument()
  })

  it('opens the dashboard from the home page link', async () => {
    mockApiGetByPath()
    renderAt('/')

    const [link] = await screen.findAllByRole('link', { name: 'Go to dashboard' })
    fireEvent.click(link)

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
    ['/forgot-password', 'Reset your password'],
  ])('shows the %s page when signed out', async (path, heading) => {
    mockApiGetByPath({ [SESSION_URL]: NO_SESSION })

    renderAt(path)

    expect(await screen.findByRole('heading', { name: heading })).toBeInTheDocument()
  })

  // The pages' own tests cover their states; here the route only has to reach
  // the page, which starts by checking the link's key.
  it.each(['/verify-email/some-key', '/reset-password/some-key'])(
    'routes %s to its page, which checks the link first',
    async (path) => {
      mockApiGetPending() // the key check stays in flight

      renderAt(path)

      expect(await screen.findByText('Checking your link…')).toBeInTheDocument()
    },
  )

  it('routes /auth/callback to the GitHub return page', async () => {
    mockApiGetByPath({ [SESSION_URL]: NO_SESSION })

    renderAt('/auth/callback?error=cancelled')

    expect(
      await screen.findByRole('heading', { name: "GitHub sign-in didn't finish" }),
    ).toBeInTheDocument()
  })

  it('shows "Page not found" for an unknown path', () => {
    renderAt('/no-such-page')

    expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Go home' })).toHaveAttribute('href', '/')
  })
})
