import '@testing-library/jest-dom/vitest'

import { cleanup } from '@testing-library/react'
import { createElement } from 'react'
import { afterEach, vi } from 'vitest'

// Monaco can't run in jsdom (and loads from a CDN), so every test gets a textarea
// that takes the same props: value or defaultValue, onChange, language and the
// options it reads. Like Monaco, it's uncontrolled when given only defaultValue;
// data-controlled says which way it was used.
interface MonacoStubProps {
  value?: string
  defaultValue?: string
  onChange?: (value: string | undefined) => void
  language: string
  options?: { ariaLabel?: string; readOnly?: boolean }
}
vi.mock('@monaco-editor/react', () => ({
  default: ({ value, defaultValue, onChange, language, options }: MonacoStubProps) =>
    createElement('textarea', {
      'aria-label': options?.ariaLabel,
      'data-language': language,
      'data-testid': 'monaco',
      'data-controlled': String(value !== undefined),
      value,
      defaultValue,
      readOnly: options?.readOnly,
      onChange: (event: { target: { value: string } }) => onChange?.(event.target.value),
    }),
  loader: { config: () => undefined },
}))

// Radix Select calls these pointer and scrolling methods, which jsdom lacks.
Element.prototype.hasPointerCapture ??= () => false
Element.prototype.releasePointerCapture ??= () => undefined
Element.prototype.scrollIntoView ??= () => undefined

// jsdom has no ResizeObserver, which Radix menus use to position themselves.
// A stand-in that never reports a size is enough for tests.
class ResizeObserverStub {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
}
globalThis.ResizeObserver ??= ResizeObserverStub

// Vitest globals are off, so Testing Library can't register its own cleanup.
afterEach(() => {
  cleanup()
})
