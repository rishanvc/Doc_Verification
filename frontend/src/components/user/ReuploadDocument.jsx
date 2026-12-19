import { ChevronDown, RefreshCw } from 'lucide-react'
import { useState } from 'react'
import toast from 'react-hot-toast'
import { documentService } from '../../services/documentService'
import { getErrorMessage, getFieldErrors } from '../../utils/errors'
import Button from '../ui/Button'
import FormField from '../ui/FormField'
import Modal from '../ui/Modal'
import FileDropzone from './FileDropzone'
import UploadProgress from './UploadProgress'

/** Modal for replacing a rejected document. OCR runs again on the server. */
export default function ReuploadDocument({ doc, open, onClose, onDone }) {
  const [file, setFile] = useState(null)
  const [showDetails, setShowDetails] = useState(false)
  const [details, setDetails] = useState({ name_on_document: doc.name_on_document, document_number: '', date_of_birth: doc.date_of_birth || '' })
  const [errors, setErrors] = useState({})
  const [progress, setProgress] = useState(null)

  const close = () => {
    if (progress !== null) return // don't close mid-upload
    setFile(null)
    setErrors({})
    onClose()
  }

  const submit = async () => {
    if (!file) {
      setErrors({ file: 'Choose a new file to upload.' })
      return
    }
    const form = new FormData()
    form.append('file', file)
    if (showDetails) {
      if (details.name_on_document) form.append('name_on_document', details.name_on_document)
      if (details.document_number) form.append('document_number', details.document_number)
      if (details.date_of_birth) form.append('date_of_birth', details.date_of_birth)
    }
    setErrors({})
    setProgress(0)
    try {
      const updated = await documentService.reupload(doc.id, form, setProgress)
      toast.success('New document uploaded. It is back in the review queue.')
      window.dispatchEvent(new Event('notifications:changed'))
      setFile(null)
      setProgress(null)
      onDone(updated)
    } catch (err) {
      setProgress(null)
      setErrors(getFieldErrors(err))
      toast.error(getErrorMessage(err))
    }
  }

  const busy = progress !== null

  return (
    <Modal
      open={open}
      onClose={close}
      title={`Reupload ${doc.document_type_display}`}
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={close} disabled={busy}>Cancel</Button>
          <Button onClick={submit} loading={busy} icon={RefreshCw}>Upload new file</Button>
        </>
      }
    >
      <div className="space-y-4">
        {doc.reject_reason && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            <span className="font-semibold">Why it was rejected:</span> {doc.reject_reason}
          </div>
        )}
        <FileDropzone file={file} onFile={setFile} error={errors.file} disabled={busy} />

        <button type="button" onClick={() => setShowDetails((s) => !s)} className="flex items-center gap-1 text-sm font-medium text-indigo-600 hover:text-indigo-700">
          <ChevronDown className={`h-4 w-4 transition ${showDetails ? 'rotate-180' : ''}`} />
          Need to correct the details you entered?
        </button>
        {showDetails && (
          <div className="grid gap-4 rounded-xl border border-slate-200 p-4 sm:grid-cols-2">
            <FormField className="sm:col-span-2" label="Name on document" value={details.name_on_document}
              onChange={(e) => setDetails({ ...details, name_on_document: e.target.value })} error={errors.name_on_document} disabled={busy} />
            <FormField label="Document number (leave empty to keep)" value={details.document_number}
              onChange={(e) => setDetails({ ...details, document_number: e.target.value })} error={errors.document_number} disabled={busy} />
            <FormField label="Date of birth" type="date" value={details.date_of_birth}
              onChange={(e) => setDetails({ ...details, date_of_birth: e.target.value })} error={errors.date_of_birth} disabled={busy} />
          </div>
        )}
        {errors.non_field_errors && <p className="text-sm text-red-600">{errors.non_field_errors}</p>}
        {busy && <UploadProgress progress={progress} />}
      </div>
    </Modal>
  )
}
