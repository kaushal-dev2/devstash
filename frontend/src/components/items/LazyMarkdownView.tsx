import { lazy, Suspense } from 'react'

// react-markdown and remark-gfm load in their own chunk, only when Markdown shows.
const MarkdownView = lazy(() => import('@/components/items/MarkdownView'))

interface LazyMarkdownViewProps {
  content: string
}

/** The formatted Markdown, with the raw text shown until it loads. */
export function LazyMarkdownView({ content }: LazyMarkdownViewProps) {
  return (
    <Suspense fallback={<p className="text-sm whitespace-pre-wrap">{content}</p>}>
      <MarkdownView content={content} />
    </Suspense>
  )
}
