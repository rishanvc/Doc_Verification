import { AlertCircle, ArrowLeft, Mail, Phone, RefreshCw, Save, UserRound } from 'lucide-react'
import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { Link, useParams } from 'react-router-dom'
import DocumentViewer from '../../components/admin/DocumentViewer'
import OCRTextViewer, { OCRChecks } from '../../components/admin/OCRTextViewer'
import ReviewActions from '../../components/admin/ReviewActions'
import Button from '../../components/ui/Button'
import DocumentTypeIcon from '../../components/ui/DocumentTypeIcon'
import EmptyState from '../../components/ui/EmptyState'
import { PageLoader } from '../../components/ui/Loader'
import StatusBadge from '../../components/ui/StatusBadge'
import { adminService } from '../../services/adminService'
import { getErrorMessage } from '../../utils/errors'
import { formatDateTime, formatDob, formatFileSize } from '../../utils/format'

function NotesEditor({ doc, onSaved }) {
  const [notes, setNotes] = useState(doc.verification_notes || '')
  const [saving, setSaving] = useState(false)
  const dirty = notes !== (doc.verification_notes || '')

  const save = async () => {
    setSaving(true)
    try {
      onSaved(await adminService.saveNotes(doc.id, notes))
      toast.success('Remarks saved')
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="card p-5">
      <h2 className="font-semibold text-slate-900">Internal remarks</h2>
      <p className="mt-0.5 text-xs text-slate-500">Only admins can see these.</p>
      <textarea className="input mt-3 min-h-20" value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={2000}
        placeholder="Add a remark for other officers…" aria-label="Internal remarks" />
      <div className="mt-3 flex justify-end">
        <Button size="sm" variant="secondary" icon={Save} onClick={save} loading={saving} disabled={!dirty}>Save remarks</Button>
      </div>
    </section>
  )
}

export default function ReviewDocument() {
  const { id } = useParams()
  const [doc, setDoc] = useState(null)
  const [notFound, setNotFound] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [rerunning, setRerunning] = useState(false)

  useEffect(() => {
    adminService
      .document(id)
      .then(setDoc)
      .catch((err) => (err.response?.status === 404 ? setNotFound(true) : toast.error(getErrorMessage(err))))
  }, [id])

  const review = async (payload) => {
    setSubmitting(true)
    try {
      const updated = await adminService.review(doc.id, payload)
      setDoc(updated)
      toast.success(payload.status === 'approved' ? 'Document approved — user notified' : 'Document rejected — user notified')
      return true
    } catch (err) {
      toast.error(getErrorMessage(err))
      return false
    } finally {
      setSubmitting(false)
    }
  }

  const rerun = async () => {
    setRerunning(true)
    try {
      const updated = await adminService.rerunOcr(doc.id)
      setDoc(updated)
      toast.success(updated.ocr_status === 'success' ? `OCR complete (${Math.round(updated.ocr_confidence)}% confidence)` : 'OCR could not read the document')
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setRerunning(false)
    }
  }

  if (notFound) {
    return (
      <div className="card">
        <EmptyState icon={AlertCircle} title="Document not found"
          action={<Link to="/admin/documents"><Button>Back to documents</Button></Link>} />
      </div>
    )
  }
  if (!doc) return <PageLoader />

  return (
    <div>
      <Link to="/admin/documents" className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-slate-800">
        <ArrowLeft className="h-4 w-4" /> All documents
      </Link>

      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <DocumentTypeIcon type={doc.document_type} size="lg" />
          <div>
            <h1 className="text-2xl font-bold text-slate-900">{doc.document_type_display}</h1>
            <p className="text-sm text-slate-500">
              Uploaded {formatDateTime(doc.uploaded_at)} · {formatFileSize(doc.file_size)}
              {doc.reupload_count > 0 && (
                <span className="ml-2 inline-flex items-center gap-1 text-amber-700">
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden /> Reuploaded {doc.reupload_count}×
                </span>
              )}
            </p>
          </div>
        </div>
        <StatusBadge status={doc.status} size="lg" />
      </div>

      <div className="grid gap-6 xl:grid-cols-5">
        {/* Left: the document itself + OCR text */}
        <div className="space-y-6 xl:col-span-3">
          <DocumentViewer documentId={doc.id} fileType={doc.file_type} filename={doc.original_filename} version={doc.reupload_count} />
          <OCRTextViewer doc={doc} onRerun={rerun} rerunning={rerunning} />
        </div>

        {/* Right: who, what they claimed, and the decision */}
        <div className="space-y-6 xl:col-span-2">
          <ReviewActions doc={doc} onReview={review} submitting={submitting} />

          <section className="card p-5">
            <h2 className="mb-3 font-semibold text-slate-900">Uploaded by</h2>
            <div className="space-y-2 text-sm">
              <p className="flex items-center gap-2 text-slate-900"><UserRound className="h-4 w-4 text-slate-400" aria-hidden /> {doc.user.full_name}</p>
              <p className="flex items-center gap-2 text-slate-600"><Mail className="h-4 w-4 text-slate-400" aria-hidden /> {doc.user.email}</p>
              {doc.user.phone && <p className="flex items-center gap-2 text-slate-600"><Phone className="h-4 w-4 text-slate-400" aria-hidden /> {doc.user.phone}</p>}
            </div>
          </section>

          <section className="card p-5">
            <h2 className="font-semibold text-slate-900">Entered details vs OCR</h2>
            <p className="mb-2 text-xs text-slate-500">Automatic hints — always confirm against the document itself.</p>
            <OCRChecks checks={doc.ocr_checks} />
            <dl className="mt-3 grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3 text-sm">
              <div><dt className="text-xs text-slate-500">Number entered</dt><dd className="font-mono font-medium text-slate-900">{doc.document_number || '—'}</dd></div>
              <div><dt className="text-xs text-slate-500">DOB entered</dt><dd className="font-medium text-slate-900">{formatDob(doc.date_of_birth)}</dd></div>
            </dl>
          </section>

          <NotesEditor key={doc.verification_notes} doc={doc} onSaved={setDoc} />

          {doc.history?.length > 0 && (
            <section className="card p-5">
              <h2 className="mb-3 font-semibold text-slate-900">History</h2>
              <ol className="space-y-3">
                {doc.history.map((h) => (
                  <li key={h.id} className="flex gap-3">
                    <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${h.actor_role === 'admin' ? 'bg-slate-700' : 'bg-indigo-400'}`} aria-hidden />
                    <div>
                      <p className="text-sm text-slate-700">{h.description}</p>
                      <p className="text-xs text-slate-400">{formatDateTime(h.created_at)}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          )}
        </div>
      </div>
    </div>
  )
}
