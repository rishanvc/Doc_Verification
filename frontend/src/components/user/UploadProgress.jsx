import { ScanText } from 'lucide-react'

/** Upload progress bar, then a "reading your document" state while the server runs OCR. */
export default function UploadProgress({ progress }) {
  const processing = progress >= 100
  return (
    <div className="rounded-xl border border-indigo-100 bg-indigo-50/60 p-4" role="status" aria-live="polite">
      <div className="mb-2 flex items-center justify-between text-sm">
        <span className="flex items-center gap-2 font-medium text-indigo-900">
          {processing && <ScanText className="h-4 w-4 animate-pulse" aria-hidden />}
          {processing ? 'Upload complete — reading your document…' : 'Uploading…'}
        </span>
        <span className="text-indigo-700 tabular">{processing ? '' : `${progress}%`}</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-indigo-100">
        <div
          className={`h-full rounded-full bg-indigo-600 transition-all ${processing ? 'animate-pulse' : ''}`}
          style={{ width: `${Math.max(progress, 4)}%` }}
        />
      </div>
    </div>
  )
}
