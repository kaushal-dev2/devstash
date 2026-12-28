import ReactMarkdown, { type Components } from 'react-markdown'
import remarkGfm from 'remark-gfm'

// Links leave the app in a new tab, cut off from it (spec decision 5).
const COMPONENTS: Components = {
  a: ({ href, children }) => (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  ),
}

interface MarkdownViewProps {
  content: string
}

/** Markdown as formatted text. react-markdown never renders raw HTML by default,
 * so a <script> in a note shows as text. Loaded lazily (default export). */
export default function MarkdownView({ content }: MarkdownViewProps) {
  return (
    <div className="prose prose-sm prose-invert max-w-none">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={COMPONENTS}>
        {content}
      </ReactMarkdown>
    </div>
  )
}
