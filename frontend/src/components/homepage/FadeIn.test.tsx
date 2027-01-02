import { act, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { FadeIn } from '@/components/homepage/FadeIn'
import { FakeIntersectionObserver, mockReducedMotion } from '@/test/motionMocks'

afterEach(() => {
  vi.unstubAllGlobals()
  FakeIntersectionObserver.instances = []
})

const wrapper = () => screen.getByText('Hello').parentElement

function renderFadeIn(): void {
  render(
    <FadeIn>
      <p>Hello</p>
    </FadeIn>,
  )
}

describe('FadeIn', () => {
  it('hides its children until they are reached, then keeps them', () => {
    vi.stubGlobal('IntersectionObserver', FakeIntersectionObserver)
    renderFadeIn()
    const [observer] = FakeIntersectionObserver.instances
    expect(wrapper()).toHaveClass('opacity-0')

    act(() => observer.report(false))
    expect(wrapper()).toHaveClass('opacity-0')

    act(() => observer.report(true))
    expect(wrapper()).not.toHaveClass('opacity-0')
    expect(observer.disconnect).toHaveBeenCalled()
  })

  it('shows them at once with reduced motion', () => {
    vi.stubGlobal('IntersectionObserver', FakeIntersectionObserver)
    mockReducedMotion(true)
    renderFadeIn()

    expect(wrapper()).not.toHaveClass('opacity-0')
    expect(FakeIntersectionObserver.instances).toHaveLength(0)
  })

  it('shows them at once in a browser without IntersectionObserver', () => {
    renderFadeIn()

    expect(wrapper()).not.toHaveClass('opacity-0')
  })
})
