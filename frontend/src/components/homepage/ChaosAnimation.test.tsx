import { render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { ChaosAnimation } from '@/components/homepage/ChaosAnimation'
import { FakeIntersectionObserver, mockReducedMotion } from '@/test/motionMocks'

/** The frames waiting to run, as the browser would hold them. */
let frames: Map<number, FrameRequestCallback>

beforeEach(() => {
  frames = new Map()
  let nextId = 1
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    frames.set(nextId, callback)
    return nextId++
  })
  vi.stubGlobal('cancelAnimationFrame', (id: number) => frames.delete(id))
})

afterEach(() => {
  vi.unstubAllGlobals()
  FakeIntersectionObserver.instances = []
})

function runFrame(): void {
  const waiting = [...frames.values()]
  frames.clear()
  for (const callback of waiting) callback(0)
}

function firstIcon(container: HTMLElement): HTMLElement {
  return container.firstElementChild?.firstElementChild as HTMLElement
}

describe('ChaosAnimation', () => {
  it('moves the icons, one frame after another', () => {
    const { container } = render(<ChaosAnimation />)
    expect(firstIcon(container).style.transform).toBe('')

    runFrame()

    expect(firstIcon(container).style.transform).toContain('translate(')
    expect(frames.size).toBe(1)
  })

  it('stays still with reduced motion', () => {
    mockReducedMotion(true)
    const { container } = render(<ChaosAnimation />)

    expect(frames.size).toBe(0)
    expect(firstIcon(container).style.transform).toBe('')
  })

  it('runs only while it is on screen', () => {
    vi.stubGlobal('IntersectionObserver', FakeIntersectionObserver)
    render(<ChaosAnimation />)
    const [observer] = FakeIntersectionObserver.instances
    expect(frames.size).toBe(0)

    observer.report(true)
    runFrame()
    expect(frames.size).toBe(1)

    observer.report(false)
    expect(frames.size).toBe(0)
  })

  it('stops when the page is left', () => {
    vi.stubGlobal('IntersectionObserver', FakeIntersectionObserver)
    const { unmount } = render(<ChaosAnimation />)
    const [observer] = FakeIntersectionObserver.instances
    observer.report(true)

    unmount()

    expect(frames.size).toBe(0)
    expect(observer.disconnect).toHaveBeenCalled()
  })
})
