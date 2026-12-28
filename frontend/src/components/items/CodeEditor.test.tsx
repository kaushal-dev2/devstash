import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { CodeEditor } from '@/components/items/CodeEditor'

let writeText: ReturnType<typeof vi.fn>

beforeEach(() => {
  writeText = vi.fn().mockResolvedValue(undefined)
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
})

afterEach(() => {
  Reflect.deleteProperty(navigator, 'clipboard')
})

describe('CodeEditor', () => {
  it('shows the code with its language in the header', async () => {
    render(<CodeEditor value="SELECT 1" language="sql" />)

    const editor = await screen.findByTestId('monaco')
    expect(editor).toHaveValue('SELECT 1')
    expect(editor).toHaveAttribute('data-language', 'sql')
    expect(screen.getByText('SQL')).toBeInTheDocument()
  })

  it('reports changes', async () => {
    const onChange = vi.fn()
    render(<CodeEditor value="" language="" onChange={onChange} />)

    fireEvent.change(await screen.findByTestId('monaco'), { target: { value: 'echo' } })

    expect(onChange).toHaveBeenCalledWith('echo')
    expect(screen.getByText('Plain Text')).toBeInTheDocument()
  })

  it('can be read-only', async () => {
    render(<CodeEditor value="ls" language="bash" readOnly ariaLabel="Deploy code" />)

    expect(await screen.findByLabelText('Deploy code')).toHaveAttribute('readonly')
  })

  it('copies the code from the header', async () => {
    render(<CodeEditor value="npm test" language="bash" />)

    fireEvent.click(screen.getByRole('button', { name: 'Copy Bash / Shell' }))

    expect(writeText).toHaveBeenCalledWith('npm test')
    expect(await screen.findByText('Copied')).toBeInTheDocument()
  })
})
