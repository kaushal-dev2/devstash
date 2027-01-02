import { FlaskConical } from 'lucide-react'

/** Tells people uploads don't last, wherever files and images are shown or added. */
export function UploadNotice() {
  return (
    <p className="flex items-start gap-2 rounded-md border border-yellow-500/30 bg-yellow-500/10 p-3 text-sm">
      <FlaskConical className="mt-0.5 size-4 shrink-0 text-yellow-500" aria-hidden="true" />
      <span>
        <strong className="font-medium">Experimental.</strong> Files and images are deleted 1 hour after
        upload. DevStash is a learning project.
      </span>
    </p>
  )
}
