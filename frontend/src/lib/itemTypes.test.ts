import { describe, expect, it } from 'vitest'

import { MOCK_ITEM_TYPES } from '@/lib/mockData'
import { typeFromRoute, typePluralLabel } from '@/lib/itemTypes'

describe('typeFromRoute', () => {
  it('finds the type whose name plus "s" is the word', () => {
    expect(typeFromRoute('snippets', MOCK_ITEM_TYPES)?.name).toBe('snippet')
  })

  it('finds nothing for an unknown word', () => {
    expect(typeFromRoute('widgets', MOCK_ITEM_TYPES)).toBeUndefined()
  })

  it('finds nothing for the name without "s"', () => {
    expect(typeFromRoute('snippet', MOCK_ITEM_TYPES)).toBeUndefined()
  })
})

describe('typePluralLabel', () => {
  it('capitalises and adds "s"', () => {
    expect(typePluralLabel('prompt')).toBe('Prompts')
  })
})
