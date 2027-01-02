import { vi } from 'vitest'

/** Stands in for the browser's IntersectionObserver, which jsdom lacks. */
export class FakeIntersectionObserver {
  static instances: FakeIntersectionObserver[] = []

  observe = vi.fn()
  disconnect = vi.fn()
  private callback: IntersectionObserverCallback

  constructor(callback: IntersectionObserverCallback) {
    this.callback = callback
    FakeIntersectionObserver.instances.push(this)
  }

  /** Tell the code that its element came on or went off the screen. */
  report(isIntersecting: boolean): void {
    const entry = { isIntersecting } as IntersectionObserverEntry
    this.callback([entry], this as unknown as IntersectionObserver)
  }
}

/** Answers the "reduce motion" media query. Undo with vi.unstubAllGlobals(). */
export function mockReducedMotion(matches: boolean): void {
  vi.stubGlobal('matchMedia', () => ({
    matches,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }))
}
