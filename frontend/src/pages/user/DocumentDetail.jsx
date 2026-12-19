import { AlertCircle, ArrowLeft, CheckCircle2, Download, RefreshCw, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { Link, useNavigate, useParams } from 'react-router-dom'
import Button from '../../components/ui/Button'
import DocumentTypeIcon from '../../components/ui/DocumentTypeIcon'
import EmptyState from '../../components/ui/EmptyState'
import FilePreview from '../../components/ui/FilePreview'
import { PageLoader } from '../../components/ui/Loader'
import { ConfirmModal } from '../../components/ui/Modal'
import StatusBadge from '../../components/ui/StatusBadge'
import ReuploadDocument from '../../components/user/ReuploadDocument'
import StatusTimeline from '../../components/user/StatusTimeline'
import { documentService } from '../../services/documentService'
import { getErrorMessage } from '../../utils/errors'
import { formatDateTime, formatDob, formatFileSize } from '../../utils/format'

function Detail({ label, value }) {
  return (
    <div className="flex justify-between gap-4 py-2.5 text-sm">
      <dt className="text-slate-500">{label}</dt>
      <dd className="text-right font-medium text-slate-900">{value || '—'}</dd>
    </div>
  )
}

export default function DocumentDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [doc, setDoc] = useState(null)
  const [notFound, setNotFound] = useState(false)
  const [version, setVersion] = useState(0) // bump to reload the preview after reupload
  const [reuploadOpen, setReuploadOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    documentService
      .get(id)
      .then(setDoc)
      .catch((err) => (err.response?.status === 404 ? setNotFound(true) : toast.error(getErrorMessage(err))))
  }, [id])

  const download = async () => {
    try {
      const blob = await documentService.fileBlob(doc.id)
      const url = URL.createObjectURL(blob)
      const a = Object.assign(document.createElement('a'), { href: url, download: doc.original_filename || 'document' })
      a.click()
      URL.revokeObjectURL(url)
    } catch (err) {
      toast.error(getErrorMessage(err))
    }
  }

  const remove = async () => {
    setDeleting(true)
    try {
      await documentService.remove(doc.id)
      toast.success('Document deleted')
      navigate('/documents', { replace: true })
    } catch (err) {
      toast.error(getErrorMessage(err))
      setDeleting(false)
    }
  }

  if (notFound) {
    return (
      <div className="card">
        <EmptyState icon={AlertCircle} title="Document not found" message="It may have been deleted."
          action={<Link to="/documents"><Button>Back to My Documents</Button></Link>} />
      </div>
    )
  }
  if (!doc) return <PageLoader />

  return (
    <div>
      <Link to="/documents" className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-slate-800">
        <ArrowLeft className="h-4 w-4" /> My Documents
      </Link>

      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
          <DocumentTypeIcon type={doc.document_type} size="lg" />
          <div>
            <h1 className="text-2xl font-bold text-slate-900">{doc.document_type_display}</h1>
            <div className="mt-1"><StatusBadge status={doc.status} size="lg" /></div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" icon={Download} onClick={download}>Download</Button>
          {doc.can_delete && <Button variant="danger-outline" icon={Trash2} onClick={() => setDeleteOpen(true)}>Delete</Button>}
          {doc.can_reupload && <Button icon={RefreshCw} onClick={() => setReuploadOpen(true)}>Reupload</Button>}
        </div>
      </div>

      {doc.status === 'rejected' && (
        <div className="mb-6 flex gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 sm:p-5">
          <AlertCircle className="h-5 w-5 shrink-0 text-red-600" aria-hidden />
          <div className="flex-1">
            <p className="font-semibold text-red-900">This document was rejected</p>
            <p className="mt-1 text-sm text-red-800"><span className="font-medium">Reason:</span> {doc.reject_reason}</p>
            <p className="mt-1 text-sm text-red-700">Fix the issue and upload a new file — it goes straight back into the review queue.</p>
          </div>
        </div>
      )}
      {doc.status === 'approved' && (
        <div className="mb-6 flex gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 sm:p-5">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" aria-hidden />
          <div>
            <p className="font-semibold text-emerald-900">Verified</p>
            <p className="mt-1 text-sm text-emerald-800">This document was approved on {formatDateTime(doc.reviewed_at)}.</p>
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="card p-4 lg:col-span-2">
          <FilePreview documentId={doc.id} fileType={doc.file_type} version={version} className="h-112 sm:h-136" />
        </section>
        <div className="space-y-6">
          <section className="card p-5">
            <h2 className="mb-4 font-semibold text-slate-900">Progress</h2>
            <StatusTimeline doc={doc} />
          </section>
          <section className="card p-5">
            <h2 className="mb-1 font-semibold text-slate-900">Details</h2>
            <dl className="divide-y divide-slate-100">
              <Detail label="Name on document" value={doc.name_on_document} />
              <Detail label="Document number" value={doc.document_number} />
              <Detail label="Date of birth" value={doc.date_of_birth && formatDob(doc.date_of_birth)} />
              <Detail label="File" value={`${doc.file_type.toUpperCase()} · ${formatFileSize(doc.file_size)}`} />
              <Detail label="Uploaded" value={formatDateTime(doc.uploaded_at)} />
            </dl>
          </section>
        </div>
      </div>

      {doc.can_reupload && (
        <ReuploadDocument
          doc={doc}
          open={reuploadOpen}
          onClose={() => setReuploadOpen(false)}
          onDone={(updated) => { setDoc(updated); setVersion((v) => v + 1); setReuploadOpen(false) }}
        />
      )}
      <ConfirmModal open={deleteOpen} onClose={() => setDeleteOpen(false)} onConfirm={remove} loading={deleting}
        title="Delete this document?" confirmText="Delete"
        message={`Your ${doc.document_type_display} and its file will be permanently removed. You can upload a new one afterwards.`} />
    </div>
  )
}
