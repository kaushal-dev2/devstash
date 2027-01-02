// Adapted from DevStash by Brad Traversy, MIT License.
interface SectionHeadingProps {
  title: string
  /** The second line, in the blue gradient. */
  highlight: string
}

/** A section's two-line heading. */
export function SectionHeading({ title, highlight }: SectionHeadingProps) {
  return (
    <h2 className="mb-4 text-3xl leading-tight font-extrabold tracking-tight md:text-4xl">
      {title}{' '}
      <span className="block bg-linear-to-r from-blue-500 to-blue-300 bg-clip-text text-transparent">
        {highlight}
      </span>
    </h2>
  )
}
