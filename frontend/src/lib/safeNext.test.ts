import { describe, expect, it } from 'vitest'

import { safeNextPath } from '@/lib/safeNext'

describe('safeNextPath', () => {
  it.each(['/dashboard', '/items/snippets', '/collections/3?page=2'])('keeps %s', (path) => {
    expect(safeNextPath(path)).toBe(path)
  })

  it.each([
    'https://evil.example',
    '//evil.example',
    '/\\evil.example',
    '/\t/evil.example',
    '/\n/evil.example',
    'evil.example',
    'javascript:alert(1)',
    '',
    null,
    undefined,
  ])('sends %s to the dashboard', (next) => {
    expect(safeNextPath(next)).toBe('/dashboard')
  })
})
