// Adapted from DevStash by Brad Traversy, MIT License.
import { Bookmark, FileText, Monitor, Terminal } from 'lucide-react'
import { type ComponentType, useEffect, useRef } from 'react'

import { GitHubMark } from '@/components/auth/GitHubMark'
import { NotionMark, SlackMark, VSCodeMark } from '@/components/homepage/BrandMarks'
import { useReducedMotion } from '@/hooks/useReducedMotion'

interface ChaosIcon {
  Icon: ComponentType<{ className?: string }>
  /** Where it starts, from 0 (left or top edge) to 1 (right or bottom edge). */
  left: number
  top: number
}

const ICONS: ChaosIcon[] = [
  { Icon: NotionMark, left: 0.05, top: 0.1 },
  { Icon: GitHubMark, left: 0.35, top: 0.02 },
  { Icon: SlackMark, left: 0.68, top: 0.12 },
  { Icon: VSCodeMark, left: 0.95, top: 0.4 },
  { Icon: Monitor, left: 0.2, top: 0.55 },
  { Icon: Terminal, left: 0.5, top: 0.5 },
  { Icon: FileText, left: 0.02, top: 0.95 },
  { Icon: Bookmark, left: 0.72, top: 0.92 },
]

const ICON_SIZE = 48 // matches size-12 below
const SPEED = 0.6
const MIN_SPEED = 0.3
const REPEL_RADIUS = 80
const REPEL_FORCE = 0.5

interface Point {
  x: number
  y: number
}

interface IconState extends Point {
  vx: number
  vy: number
  rotation: number
  rotationSpeed: number
}

/** The picture of scattered tools: icons that drift and avoid the mouse. */
export function ChaosAnimation() {
  const boxRef = useRef<HTMLDivElement>(null)
  const reducedMotion = useReducedMotion()

  useEffect(() => {
    if (!boxRef.current || reducedMotion) return
    return animateIcons(boxRef.current)
  }, [reducedMotion])

  return (
    <div
      ref={boxRef}
      aria-hidden="true"
      className="relative h-56 overflow-hidden rounded-xl border border-border bg-card md:h-72"
    >
      {ICONS.map(({ Icon, left, top }, index) => (
        <div
          key={index}
          className="absolute size-12 text-muted-foreground/70"
          style={{ left: startPosition(left), top: startPosition(top) }}
        >
          <Icon className="size-full" />
        </div>
      ))}
    </div>
  )
}

function startPosition(fraction: number): string {
  return `calc((100% - ${ICON_SIZE}px) * ${fraction})`
}

/**
 * Move the box's icons until the returned function is called. It writes to the
 * elements directly: going through React's state 60 times a second would
 * re-render the picture each time. Off screen it stops, to save battery.
 */
function animateIcons(box: HTMLElement): () => void {
  const elements = Array.from(box.children) as HTMLElement[]
  const states = ICONS.map((icon) => startState(icon, box))
  let mouse: Point | null = null
  let frame = 0

  function draw() {
    const maxX = box.clientWidth - ICON_SIZE
    const maxY = box.clientHeight - ICON_SIZE
    states.forEach((state, index) => {
      move(state, { x: maxX, y: maxY }, mouse)
      // CSS already puts the icon at its start, so only the difference is applied.
      const x = state.x - maxX * ICONS[index].left
      const y = state.y - maxY * ICONS[index].top
      elements[index].style.transform = `translate(${x}px, ${y}px) rotate(${state.rotation}deg)`
    })
    frame = requestAnimationFrame(draw)
  }
  function start() {
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(draw)
  }
  function followMouse(event: MouseEvent) {
    const { left, top } = box.getBoundingClientRect()
    mouse = { x: event.clientX - left, y: event.clientY - top }
  }
  function forgetMouse() {
    mouse = null
  }

  let observer: IntersectionObserver | undefined
  if ('IntersectionObserver' in window) {
    observer = new IntersectionObserver((entries) => {
      if (entries[entries.length - 1].isIntersecting) start()
      else cancelAnimationFrame(frame)
    })
    observer.observe(box)
  } else {
    start()
  }
  box.addEventListener('mousemove', followMouse)
  box.addEventListener('mouseleave', forgetMouse)

  return () => {
    cancelAnimationFrame(frame)
    observer?.disconnect()
    box.removeEventListener('mousemove', followMouse)
    box.removeEventListener('mouseleave', forgetMouse)
    for (const element of elements) element.style.transform = ''
  }
}

function startState({ left, top }: ChaosIcon, box: HTMLElement): IconState {
  const angle = Math.random() * Math.PI * 2
  return {
    x: (box.clientWidth - ICON_SIZE) * left,
    y: (box.clientHeight - ICON_SIZE) * top,
    vx: Math.cos(angle) * SPEED,
    vy: Math.sin(angle) * SPEED,
    rotation: 0,
    rotationSpeed: (Math.random() - 0.5) * 0.8,
  }
}

/** One frame: pushed by the mouse, slowed by friction, bounced off the edges. */
function move(state: IconState, max: Point, mouse: Point | null): void {
  if (mouse) pushAway(state, mouse)
  state.vx *= 0.98
  state.vy *= 0.98
  if (Math.hypot(state.vx, state.vy) < MIN_SPEED) {
    const angle = Math.atan2(state.vy, state.vx)
    state.vx = Math.cos(angle) * MIN_SPEED
    state.vy = Math.sin(angle) * MIN_SPEED
  }
  state.x += state.vx
  state.y += state.vy
  if (state.x < 0 || state.x > max.x) {
    state.vx = state.x < 0 ? Math.abs(state.vx) : -Math.abs(state.vx)
    state.x = Math.min(Math.max(state.x, 0), max.x)
  }
  if (state.y < 0 || state.y > max.y) {
    state.vy = state.y < 0 ? Math.abs(state.vy) : -Math.abs(state.vy)
    state.y = Math.min(Math.max(state.y, 0), max.y)
  }
  state.rotation += state.rotationSpeed
}

function pushAway(state: IconState, mouse: Point): void {
  const dx = state.x + ICON_SIZE / 2 - mouse.x
  const dy = state.y + ICON_SIZE / 2 - mouse.y
  const distance = Math.hypot(dx, dy)
  if (distance === 0 || distance >= REPEL_RADIUS) return
  const force = ((REPEL_RADIUS - distance) / REPEL_RADIUS) * REPEL_FORCE
  state.vx += (dx / distance) * force
  state.vy += (dy / distance) * force
}
