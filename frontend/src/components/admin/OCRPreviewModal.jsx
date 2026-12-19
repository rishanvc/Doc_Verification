import { Link } from 'react-router-dom'
import Button from '../ui/Button'
import Modal from '../ui/Modal'
import OCRConfidenceBadge from './OCRConfidenceBadge'

/** Quick look at the extracted text from the documents table. Full text loads on the review page. */
export default function OCRPreviewModal({ doc, onClose }) {
  if (!doc) return null
  return (
    <Modal
      open={Boolean(doc)}
      onClose={onClose}
      title={`OCR preview — ${doc.document_type_display}`}
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Close</Button>
          <Link to={`/admin/documents/${doc.id}`}><Button>Open review page</Button></Link>
        </>
      }
    >
      <div className="mb-3 flex flex-wrap items-center gap-3 text-sm">
        <span className="font-medium text-slate-900">{doc.user.full_name}</span>
        <span className="text-slate-400">·</span>
        <span className="text-slate-500">{doc.user.email}</span>
        <OCRConfidenceBadge confidence={doc.ocr_confidence} ocrStatus={doc.ocr_status} />
      </div>
      {doc.extracted_text_preview ? (
        <pre className="whitespace-pre-wrap rounded-xl bg-slate-900 p-4 font-mono text-sm text-slate-100">{doc.extracted_text_preview}</pre>
      ) : (
        <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">No text was extracted from this document.</p>
      )}
      <p className="mt-2 text-xs text-slate-500">This is a short preview. Open the review page to see the full text and field checks.</p>
    </Modal>
  )
}
