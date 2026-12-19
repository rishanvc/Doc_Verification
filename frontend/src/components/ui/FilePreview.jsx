import { FileText, ImageOff } from 'lucide-react'
import { useDocumentFile } from '../../hooks/useDocumentFile'
import { Spinner } from './Loader'

/** Shows a protected document (image or PDF) loaded through the API. */
export default function FilePreview({ documentId, fileType, version = 0, className = 'h-80' }) {
  const { url, loading, error } = useDocumentFile(documentId, { version })

  if (loading) {
    return (
      <div className={`flex items-center justify-center rounded-xl bg-slate-100 ${className}`}>
        <Spinner className="h-7 w-7" />
      </div>
    )
  }
  if (error || !url) {
    return (
      <div className={`flex flex-col items-center justify-center gap-2 rounded-xl bg-slate-100 text-slate-500 ${className}`}>
        <ImageOff className="h-8 w-8" aria-hidden />
        <p className="text-sm">Preview unavailable</p>
      </div>
    )
  }
  if (fileType === 'pdf') {
    return <iframe src={url} title="Document preview" className={`w-full rounded-xl border border-slate-200 bg-slate-100 ${className}`} />
  }
  return (
    <div className={`flex items-center justify-center overflow-hidden rounded-xl bg-slate-100 ${className}`}>
      <img src={url} alt="Uploaded document" className="max-h-full max-w-full object-contain" />
    </div>
  )
}

/** Small square thumbnail for lists (PDFs show an icon to save bandwidth). */
export function FileThumb({ documentId, fileType }) {
  const { url } = useDocumentFile(documentId, { enabled: fileType !== 'pdf' })
  return (
    <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-slate-100">
      {fileType === 'pdf' ? (
        <FileText className="h-6 w-6 text-red-500" aria-label="PDF file" />
      ) : url ? (
        <img src={url} alt="" className="h-full w-full object-cover" />
      ) : (
        <Spinner className="h-4 w-4" />
      )}
    </div>
  )
}
