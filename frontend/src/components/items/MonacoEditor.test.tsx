import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import MonacoEditor from '@/components/items/MonacoEditor'

describe('MonacoEditor', () => {
  it('lets an editable editor own its text and reports changes', () => {
    const onChange = vi.fn()
    const { rerender } = render(
      <MonacoEditor
        value="const a = 1"
        onChange={onChange}
        language="typescript"
        readOnly={false}
        ariaLabel="Content"
      />,
    )
    const editor = screen.getByTestId('monaco')
    expect(editor).toHaveAttribute('data-controlled', 'false')
    expect(editor).toHaveValue('const a = 1')

    fireEvent.change(editor, { target: { value: 'const a = 12' } })
    // The form's next render passes an older value back; the editor keeps its text.
    rerender(
      <MonacoEditor
        value="const a = 1"
        onChange={onChange}
        language="typescript"
        readOnly={false}
        ariaLabel="Content"
      />,
    )

    expect(onChange).toHaveBeenCalledWith('const a = 12')
    expect(screen.getByTestId('monaco')).toHaveValue('const a = 12')
  })

  it('makes a read-only editor follow its value', () => {
    const { rerender } = render(
      <MonacoEditor value="ls" language="bash" readOnly ariaLabel="Deploy code" />,
    )
    expect(screen.getByTestId('monaco')).toHaveAttribute('data-controlled', 'true')

    rerender(<MonacoEditor value="ls -la" language="bash" readOnly ariaLabel="Deploy code" />)

    expect(screen.getByTestId('monaco')).toHaveValue('ls -la')
  })
})
