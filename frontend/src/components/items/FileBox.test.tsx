import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { FileBox } from '@/components/items/FileBox'

const PNG = new File(['12345'], 'shot.png', { type: 'image/png' })

function renderBox(props: { file?: File; disabled?: boolean } = {}) {
  const onChoose = vi.fn()
  const onRemove = vi.fn()
  render(
    <FileBox
      id="f"
      type="image"
      file={props.file ?? null}
      onChoose={onChoose}
      onRemove={onRemove}
      disabled={props.disabled ?? false}
    />,
  )
  return { onChoose, onRemove, box: screen.getByTestId('file-box') }
}

describe('FileBox', () => {
  it('offers the allowed images and the limit', () => {
    renderBox()

    expect(screen.getByLabelText(/Drop an image here/)).toHaveAttribute('accept', '.png,.jpg,.jpeg,.gif,.webp')
    expect(screen.getByText('PNG, JPEG, GIF or WebP, max 3 MB')).toBeInTheDocument()
  })

  it('passes on a picked file', () => {
    const { onChoose } = renderBox()

    fireEvent.change(screen.getByLabelText(/Drop an image here/), { target: { files: [PNG] } })

    expect(onChoose).toHaveBeenCalledWith([PNG])
  })

  it('passes on every dropped file, and replaces a chosen one', () => {
    const { onChoose, box } = renderBox({ file: PNG })
    const other = new File(['x'], 'other.png')

    fireEvent.drop(box, { dataTransfer: { files: [other, PNG] } })

    expect(onChoose).toHaveBeenCalledWith([other, PNG])
  })

  it('stops the browser from opening a dropped file, even while disabled', () => {
    const { onChoose, box } = renderBox({ disabled: true })

    // fireEvent returns false when the default action was prevented.
    expect(fireEvent.dragOver(box)).toBe(false)
    expect(fireEvent.drop(box, { dataTransfer: { files: [PNG] } })).toBe(false)
    expect(onChoose).not.toHaveBeenCalled()
  })

  it('shows the chosen file and removes it', () => {
    const { onRemove } = renderBox({ file: PNG })

    expect(screen.getByText('shot.png')).toBeInTheDocument()
    expect(screen.getByText('5 B')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Remove shot.png' }))

    expect(onRemove).toHaveBeenCalled()
  })
})
