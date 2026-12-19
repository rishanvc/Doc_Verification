import { Download, ImageOff, Maximize2, RotateCw, ZoomIn, ZoomOut } from 'lucide-react'
import { useState } from 'react'
import { useDocumentFile } from '../../hooks/useDocumentFile'
import { Spinner } from '../ui/Loader'

const MIN_ZOOM = 0.5
const MAX_ZOOM = 3

/** Image viewer with zoom + rotate (for checking small print), or the browser's PDF viewer. */
export default function DocumentViewer({ documentId, fileType, filename, version = 0 }) {
  const { url, loading, error } = useDocumentFile(documentId, { version })
  const [zoom, setZoom] = useState(1)
  const [rotation, setRotation] = useState(0)

  const zoomBy = (delta) => setZoom((z) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, +(z + delta).toFixed(2))))
  const reset = () => { setZoom(1); setRotation(0) }

  const download = () => {
    if (!url) return
    Object.assign(document.createElement('a'), { href: url, download: filename || 'document' }).click()
  }

  const toolBtn = 'rounded-lg p-2 text-slate-600 hover:bg-slate-100 disabled:opacity-40'

  return (
    <div className="card overflow-hidden">
      <div className="flex items-center justify-between gap-2 border-b border-slate-200 px-3 py-2">
        <p className="truncate px-1 text-sm font-medium text-slate-700" title={filename}>{filename}</p>
        <div className="flex shrink-0 items-center gap-0.5">
          {fileType !== 'pdf' && (
            <>
              <button className={toolBtn} onClick={() => zoomBy(-0.25)} disabled={zoom <= MIN_ZOOM} aria-label="Zoom out"><ZoomOut className="h-4 w-4" /></button>
              <span className="w-12 text-center text-xs font-medium text-slate-600 tabular">{Math.round(zoom * 100)}%</span>
              <button className={toolBtn} onClick={() => zoomBy(0.25)} disabled={zoom >= MAX_ZOOM} aria-label="Zoom in"><ZoomIn className="h-4 w-4" /></button>
              <button className={toolBtn} onClick={() => setRotation((r) => (r + 90) % 360)} aria-label="Rotate"><RotateCw className="h-4 w-4" /></button>
              <button className={toolBtn} onClick={reset} aria-label="Reset view"><Maximize2 className="h-4 w-4" /></button>
            </>
          )}
          <button className={toolBtn} onClick={download} disabled={!url} aria-label="Download"><Download className="h-4 w-4" /></button>
        </div>
      </div>

      <div className="h-104 bg-slate-100 sm:h-144">
        {loading ? (
          <div className="flex h-full items-center justify-center"><Spinner className="h-8 w-8" /></div>
        ) : error || !url ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-slate-500">
            <ImageOff className="h-8 w-8" aria-hidden /> <p className="text-sm">Could not load the document.</p>
          </div>
        ) : fileType === 'pdf' ? (
          <iframe src={url} title="Document" className="h-full w-full" />
        ) : (
          <div className="h-full overflow-auto" onDoubleClick={() => zoomBy(zoom >= 2 ? -zoom + 1 : 0.5)}>
            {/* Zoom in: the box grows and becomes scrollable. Zoom out: the image shrinks inside it. */}
            <div
              className="flex items-center justify-center p-4"
              style={{ width: `${Math.max(zoom, 1) * 100}%`, height: `${Math.max(zoom, 1) * 100}%` }}
            >
              <img
                src={url}
                alt="Uploaded document"
                className="max-h-full max-w-full object-contain shadow-md transition-transform duration-200"
                style={{ transform: `rotate(${rotation}deg) scale(${Math.min(zoom, 1)})` }}
                draggable={false}
              />
            </div>
          </div>
        )}
      </div>
      {fileType !== 'pdf' && <p className="border-t border-slate-200 px-4 py-2 text-xs text-slate-500">Tip: double-click the image to zoom.</p>}
    </div>
  )
}
