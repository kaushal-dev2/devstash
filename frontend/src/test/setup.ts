import '@testing-library/jest-dom/vitest'

import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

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
