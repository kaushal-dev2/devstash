import { describe, expect, it } from 'vitest'

import { parseTags } from '@/lib/tags'

describe('parseTags', () => {
  it('splits on commas and trims each name', () => {
    expect(parseTags('React, hooks ,auth')).toEqual(['React', 'hooks', 'auth'])
  })

  it('drops empty names', () => {
    expect(parseTags(' , react,, ')).toEqual(['react'])
  })

  it('gives no tags for an empty field', () => {
    expect(parseTags('')).toEqual([])
  })
})
