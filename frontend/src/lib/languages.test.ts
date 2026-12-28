import { describe, expect, it } from 'vitest'

import { LANGUAGES, languageLabel, languageOptions, monacoLanguage, PLAIN_TEXT } from '@/lib/languages'

describe('monacoLanguage', () => {
  it.each([
    ['bash', 'shell'],
    ['ZSH', 'shell'],
    ['ts', 'typescript'],
    ['yml', 'yaml'],
    ['python', 'python'],
    ['', PLAIN_TEXT],
  ])('maps %s to %s', (name, expected) => {
    expect(monacoLanguage(name)).toBe(expected)
  })
})

describe('languageOptions', () => {
  it('is the full list for a known or empty language', () => {
    expect(languageOptions('typescript')).toBe(LANGUAGES)
    expect(languageOptions('')).toBe(LANGUAGES)
  })

  it('adds a language that is not in the list', () => {
    expect(languageOptions('elixir').at(-1)).toEqual({ value: 'elixir', label: 'elixir' })
  })
})

describe('languageLabel', () => {
  it('names known, empty and unknown languages', () => {
    expect(languageLabel('csharp')).toBe('C#')
    expect(languageLabel('')).toBe('Plain Text')
    expect(languageLabel('elixir')).toBe('elixir')
  })
})
