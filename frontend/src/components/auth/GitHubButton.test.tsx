import { fireEvent, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { apiGet } from '@/api/client'
import { GITHUB_REDIRECT_URL, GitHubButton } from '@/components/auth/GitHubButton'
import { EmailNotice } from '@/components/auth/EmailNotice'
import { GITHUB_CONFIG, NO_PROVIDERS_CONFIG } from '@/test/apiMocks'
import { renderWithQueryClient } from '@/test/utils'

vi.mock('@/api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/api/client')>()),
  apiGet: vi.fn(),
}))

afterEach(() => {
  vi.mocked(apiGet).mockReset()
  document.cookie = 'csrftoken=; max-age=0'
})

function renderButton(path = '/sign-in') {
  renderWithQueryClient(
    <MemoryRouter initialEntries={[path]}>
      <GitHubButton />
      <EmailNotice />
    </MemoryRouter>,
  )
}

function field(form: HTMLFormElement, name: string): string {
  const input = form.elements.namedItem(name)
  return input instanceof HTMLInputElement ? input.value : ''
}

async function githubForm(): Promise<HTMLFormElement> {
  const button = await screen.findByRole('button', { name: 'GitHub' })
  const form = button.closest('form')
  if (!form) throw new Error('the GitHub button is not in a form')
  return form
}

describe('GitHubButton', () => {
  it("is hidden, with the plain notice, when the server doesn't offer GitHub", async () => {
    vi.mocked(apiGet).mockResolvedValue(NO_PROVIDERS_CONFIG)
    renderButton()

    expect(await screen.findByText(/printed to the server log/)).toBeInTheDocument()
    await new Promise((resolve) => setTimeout(resolve, 0))
    expect(screen.queryByRole('button', { name: 'GitHub' })).not.toBeInTheDocument()
  })

  it('posts a form to allauth for GitHub, and the notice points to it', async () => {
    vi.mocked(apiGet).mockResolvedValue(GITHUB_CONFIG)
    renderButton()

    const form = await githubForm()

    expect(form).toHaveAttribute('method', 'post')
    expect(form).toHaveAttribute('action', GITHUB_REDIRECT_URL)
    expect(field(form, 'provider')).toBe('github')
    expect(field(form, 'process')).toBe('login')
    expect(screen.getByText(/Use Sign in with GitHub\./)).toBeInTheDocument()
  })

  it('adds the CSRF token from the cookie as the form is sent', async () => {
    vi.mocked(apiGet).mockResolvedValue(GITHUB_CONFIG)
    renderButton()
    const form = await githubForm()
    document.cookie = 'csrftoken=token-123'
    form.addEventListener('submit', (event) => event.preventDefault()) // jsdom can't navigate

    fireEvent.submit(form)

    expect(field(form, 'csrfmiddlewaretoken')).toBe('token-123')
  })

  it.each([
    ['/sign-in?next=%2Fitems%2Fsnippets', '/auth/callback?next=%2Fitems%2Fsnippets'],
    ['/sign-in?next=https%3A%2F%2Fevil.example', '/auth/callback?next=%2Fdashboard'],
    ['/register', '/auth/callback?next=%2Fdashboard'],
  ])('from %s comes back to %s', async (path, callbackUrl) => {
    vi.mocked(apiGet).mockResolvedValue(GITHUB_CONFIG)
    renderButton(path)

    expect(field(await githubForm(), 'callback_url')).toBe(callbackUrl)
  })
})
