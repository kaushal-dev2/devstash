const LINE_HEIGHT = 21 // Monaco's line height at font size 14
const PADDING = 16
const MIN_HEIGHT = 100
const MAX_HEIGHT = 400

/** The code editor grows with its lines, from 100 to 400 pixels, then scrolls. */
export function codeEditorHeight(value: string): number {
  const lines = value.split('\n').length
  return Math.min(Math.max(lines * LINE_HEIGHT + PADDING, MIN_HEIGHT), MAX_HEIGHT)
}
