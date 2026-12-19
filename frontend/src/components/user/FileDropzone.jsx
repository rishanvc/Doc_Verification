import { AlertTriangle, FileText, UploadCloud, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useObjectUrl } from '../../hooks/useObjectUrl'
import { ACCEPT_ATTR, MAX_UPLOAD_MB } from '../../utils/constants'
import { validateFile } from '../../utils/fileValidation'
import { formatFileSize } from '../../utils/format'

export default function FileDropzone({ file, onFile, error, disabled }) {
  const inputRef = useRef(null)
  const [dragging, setDragging] = useState(false)
  const [localError, setLocalError] = useState('')
  const [lowRes, setLowRes] = useState(null) // { file, text } — warning belongs to one file
  const preview = useObjectUrl(file)

  // Warn about low-resolution photos, which OCR can't read well
  useEffect(() => {
    if (!file || !preview || !file.type.startsWith('image/')) return undefined
    const img = new Image()
    img.onload = () =>
      setLowRes({
        file,
        text: Math.max(img.width, img.height) < 800
          ? `Low resolution (${img.width}×${img.height}px). Text may be hard to read — a sharper photo is verified faster.`
          : '',
      })
    img.src = preview
    return () => { img.onload = null }
  }, [file, preview])
  const warning = lowRes?.file === file ? lowRes.text : ''

  const pick = (f) => {
    if (!f) return
    const err = validateFile(f)
    setLocalError(err || '')
    onFile(err ? null : f)
  }

  const onDrop = (e) => {
    e.preventDefault()
    setDragging(false)
    if (!disabled) pick(e.dataTransfer.files?.[0])
  }

  const shownError = localError || error

  if (file && preview) {
    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')
    return (
      <div>
        <div className="overflow-hidden rounded-xl border border-slate-200">
          <div className="flex h-64 items-center justify-center bg-slate-100 sm:h-80">
            {isPdf ? (
              <iframe src={preview} title="PDF preview" className="h-full w-full" />
            ) : (
              <img src={preview} alt="Selected document" className="max-h-full max-w-full object-contain" />
            )}
          </div>
          <div className="flex items-center gap-3 border-t border-slate-200 bg-white px-4 py-3">
            <FileText className={`h-5 w-5 shrink-0 ${isPdf ? 'text-red-500' : 'text-indigo-500'}`} aria-hidden />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-slate-900">{file.name}</p>
              <p className="text-xs text-slate-500">{formatFileSize(file.size)}</p>
            </div>
            {!disabled && (
              <button type="button" onClick={() => onFile(null)} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600" aria-label="Remove file">
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
        {warning && (
          <p className="mt-2 flex items-start gap-1.5 text-sm text-amber-700">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /> {warning}
          </p>
        )}
        {shownError && <p className="mt-2 text-sm text-red-600">{shownError}</p>}
      </div>
    )
  }

  return (
    <div>
      <button
        type="button"
        disabled={disabled}
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={`flex w-full flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-10 text-center transition
          ${dragging ? 'border-indigo-500 bg-indigo-50' : shownError ? 'border-red-300 bg-red-50/40' : 'border-slate-300 bg-slate-50 hover:border-indigo-400 hover:bg-indigo-50/40'}`}
      >
        <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-white shadow-sm">
          <UploadCloud className="h-6 w-6 text-indigo-600" aria-hidden />
        </span>
        <p className="text-sm font-semibold text-slate-900">
          <span className="text-indigo-600">Click to choose a file</span> or drag it here
        </p>
        <p className="mt-1 text-xs text-slate-500">JPG, PNG or PDF · up to {MAX_UPLOAD_MB} MB</p>
      </button>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT_ATTR}
        className="hidden"
        onChange={(e) => { pick(e.target.files?.[0]); e.target.value = '' }}
      />
      {shownError && <p className="mt-2 text-sm text-red-600">{shownError}</p>}
    </div>
  )
}
