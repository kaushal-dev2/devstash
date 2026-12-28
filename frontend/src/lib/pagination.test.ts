import { describe, expect, it } from 'vitest'

import { pageEntries } from '@/lib/pagination'

describe('pageEntries', () => {
  it('lists every page up to 5', () => {
    expect(pageEntries(1, 5)).toEqual([1, 2, 3, 4, 5])
  })

  it('puts an ellipsis on the far side near the start', () => {
    expect(pageEntries(1, 10)).toEqual([1, 2, 'ellipsis', 10])
  })

  it('puts ellipses on both sides in the middle', () => {
    expect(pageEntries(5, 10)).toEqual([1, 'ellipsis', 4, 5, 6, 'ellipsis', 10])
  })

  it('puts an ellipsis on the near side at the end', () => {
    expect(pageEntries(10, 10)).toEqual([1, 'ellipsis', 9, 10])
  })
})
