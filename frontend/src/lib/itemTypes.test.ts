import { describe, expect, it } from 'vitest'

import { MOCK_ITEM_TYPES } from '@/lib/mockData'
import { creatableTypeFromRoute, typeFields, typeFromRoute, typePluralLabel } from '@/lib/itemTypes'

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

describe('typeFields', () => {
  it('gives a snippet content and a language', () => {
    expect(typeFields('snippet')).toEqual({ content: true, language: true, url: false })
  })

  it('gives a note content only', () => {
    expect(typeFields('note')).toEqual({ content: true, language: false, url: false })
  })

  it('gives an upload none of them', () => {
    expect(typeFields('file')).toEqual({ content: false, language: false, url: false })
    expect(typeFields('image')).toEqual({ content: false, language: false, url: false })
  })

  it('gives a link a URL only', () => {
    expect(typeFields('link')).toEqual({ content: false, language: false, url: true })
  })
})

describe('creatableTypeFromRoute', () => {
  it('finds a creatable type from its plural', () => {
    expect(creatableTypeFromRoute('links')).toBe('link')
  })

  it('finds the upload types too', () => {
    expect(creatableTypeFromRoute('files')).toBe('file')
    expect(creatableTypeFromRoute('images')).toBe('image')
  })

  it('finds nothing for unknown words or no word', () => {
    expect(creatableTypeFromRoute('widgets')).toBeUndefined()
    expect(creatableTypeFromRoute(undefined)).toBeUndefined()
  })
})
