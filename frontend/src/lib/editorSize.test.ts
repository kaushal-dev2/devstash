import { describe, expect, it } from 'vitest'

import { codeEditorHeight } from '@/lib/editorSize'

describe('codeEditorHeight', () => {
  it('is at least 100 pixels', () => {
    expect(codeEditorHeight('one line')).toBe(100)
  })

  it('grows with the lines', () => {
    expect(codeEditorHeight('a\nb\nc\nd\ne\nf')).toBe(6 * 21 + 16)
  })

  it('stops at 400 pixels', () => {
    expect(codeEditorHeight('x\n'.repeat(100))).toBe(400)
  })
})
