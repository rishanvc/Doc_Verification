import { CheckCircle2, Info, Upload } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import toast from 'react-hot-toast'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import Button from '../../components/ui/Button'
import DocumentTypeIcon from '../../components/ui/DocumentTypeIcon'
import EmptyState from '../../components/ui/EmptyState'
import FormField from '../../components/ui/FormField'
import { PageLoader } from '../../components/ui/Loader'
import PageHeader from '../../components/ui/PageHeader'
import FileDropzone from '../../components/user/FileDropzone'
import UploadProgress from '../../components/user/UploadProgress'
import { useAuth } from '../../context/AuthContext'
import { documentService } from '../../services/documentService'
import { getErrorMessage, getFieldErrors } from '../../utils/errors'

const TIPS = [
  'Place the document on a flat, dark surface in good light.',
  'Make sure all four corners are visible and nothing is cut off.',
  'Avoid glare, shadows and blur — text must be readable.',
  'Upload the original document, not a photocopy of a photocopy.',
]

const today = new Date().toISOString().slice(0, 10)

export default function UploadDocument() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()

  const [types, setTypes] = useState(null)
  const [uploaded, setUploaded] = useState(new Set())
  const [selected, setSelected] = useState(params.get('type') || '')
  const [form, setForm] = useState({ name_on_document: user.full_name, document_number: '', date_of_birth: '' })
  const [file, setFile] = useState(null)
  const [errors, setErrors] = useState({})
  const [progress, setProgress] = useState(null)

  useEffect(() => {
    Promise.all([documentService.types(), documentService.summary()])
      .then(([typeList, summary]) => {
        const remaining = new Set(summary.remaining_types.map((t) => t.value))
        setTypes(typeList)
        setUploaded(new Set(typeList.filter((t) => !remaining.has(t.value)).map((t) => t.value)))
      })
      .catch((err) => {
        toast.error(getErrorMessage(err))
        setTypes([])
      })
  }, [])

  const rules = useMemo(() => types?.find((t) => t.value === selected), [types, selected])

  if (types === null) return <PageLoader />

  const allDone = types.length > 0 && types.every((t) => uploaded.has(t.value))
  if (allDone) {
    return (
      <div className="card">
        <EmptyState icon={CheckCircle2} title="You've uploaded every document type"
          message="Track their status on My Documents. If one is rejected, you can reupload it from there."
          action={<Link to="/documents"><Button>Go to My Documents</Button></Link>} />
      </div>
    )
  }

  const set = (name, value) => setForm((f) => ({ ...f, [name]: value }))

  const validate = () => {
    const errs = {}
    if (!selected) errs.document_type = 'Choose which document you are uploading.'
    if (form.name_on_document.trim().length < 3) errs.name_on_document = 'Enter the name exactly as printed on the document.'
    if (rules?.number_required && !form.document_number.trim()) errs.document_number = `${rules.number_label} is required.`
    if (rules?.dob_required && !form.date_of_birth) errs.date_of_birth = 'Date of birth is required.'
    if (!file) errs.file = 'Choose a file to upload.'
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  const onSubmit = async (e) => {
    e.preventDefault()
    if (!validate()) {
      toast.error('Please fix the highlighted fields.')
      return
    }
    const data = new FormData()
    data.append('document_type', selected)
    data.append('name_on_document', form.name_on_document.trim())
    data.append('document_number', form.document_number.trim())
    if (form.date_of_birth) data.append('date_of_birth', form.date_of_birth)
    data.append('file', file)

    setProgress(0)
    try {
      const doc = await documentService.upload(data, setProgress)
      window.dispatchEvent(new Event('notifications:changed'))
      toast.success(`${doc.document_type_display} uploaded. It's now waiting for verification.`)
      navigate(`/documents/${doc.id}`, { replace: true })
    } catch (err) {
      setProgress(null)
      setErrors(getFieldErrors(err))
      toast.error(getErrorMessage(err))
    }
  }

  const busy = progress !== null

  return (
    <div>
      <PageHeader title="Upload a document" subtitle="Choose the document, enter its details exactly as printed, and attach a clear photo or PDF." />

      <form onSubmit={onSubmit} className="grid gap-6 lg:grid-cols-3" noValidate>
        <div className="space-y-6 lg:col-span-2">
          {/* 1. Type */}
          <section className="card p-5 sm:p-6">
            <h2 className="mb-1 font-semibold text-slate-900">1. Document type</h2>
            <p className="mb-4 text-sm text-slate-500">You can upload one of each type.</p>
            <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Document type">
              {types.map((t) => {
                const done = uploaded.has(t.value)
                const active = selected === t.value
                return (
                  <button
                    type="button"
                    key={t.value}
                    role="radio"
                    aria-checked={active}
                    disabled={done || busy}
                    onClick={() => { setSelected(t.value); setErrors((e) => ({ ...e, document_type: undefined, document_number: undefined })) }}
                    className={`flex items-center gap-3 rounded-xl border-2 p-3.5 text-left transition disabled:cursor-not-allowed
                      ${active ? 'border-indigo-600 bg-indigo-50/60' : done ? 'border-slate-200 bg-slate-50 opacity-60' : 'border-slate-200 hover:border-indigo-300'}`}
                  >
                    <DocumentTypeIcon type={t.value} />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-slate-900">{t.label}</p>
                      <p className="text-xs text-slate-500">{done ? 'Already uploaded' : t.number_help}</p>
                    </div>
                    {active && <CheckCircle2 className="h-5 w-5 shrink-0 text-indigo-600" aria-hidden />}
                  </button>
                )
              })}
            </div>
            {errors.document_type && <p className="mt-2 text-sm text-red-600">{errors.document_type}</p>}
          </section>

          {/* 2. Details */}
          <section className="card p-5 sm:p-6">
            <h2 className="mb-1 font-semibold text-slate-900">2. Details on the document</h2>
            <p className="mb-4 text-sm text-slate-500">The officer compares these with what's printed on the document.</p>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField className="sm:col-span-2" label="Name on document" value={form.name_on_document}
                onChange={(e) => set('name_on_document', e.target.value)} error={errors.name_on_document}
                help="Exactly as printed, including middle name or initials" required disabled={busy} />
              <FormField label={rules?.number_label || 'Document number'} value={form.document_number}
                onChange={(e) => set('document_number', e.target.value)} error={errors.document_number}
                placeholder={rules?.number_placeholder} help={rules?.number_help}
                required={Boolean(rules?.number_required)} disabled={busy || !selected} autoComplete="off" />
              {(!rules || rules.dob_required) && (
                <FormField label="Date of birth" type="date" max={today} value={form.date_of_birth}
                  onChange={(e) => set('date_of_birth', e.target.value)} error={errors.date_of_birth}
                  required={Boolean(rules?.dob_required)} disabled={busy || !selected} />
              )}
            </div>
          </section>

          {/* 3. File */}
          <section className="card p-5 sm:p-6">
            <h2 className="mb-4 font-semibold text-slate-900">3. Attach the document</h2>
            <FileDropzone file={file} onFile={(f) => { setFile(f); setErrors((e) => ({ ...e, file: undefined })) }} error={errors.file} disabled={busy} />
          </section>

          {busy && <UploadProgress progress={progress} />}

          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Button variant="secondary" onClick={() => navigate(-1)} disabled={busy}>Cancel</Button>
            <Button type="submit" icon={Upload} loading={busy} size="lg">Submit for verification</Button>
          </div>
        </div>

        <aside className="space-y-4">
          <div className="card p-5">
            <h3 className="flex items-center gap-2 font-semibold text-slate-900">
              <Info className="h-4 w-4 text-indigo-600" aria-hidden /> Tips for faster approval
            </h3>
            <ul className="mt-3 space-y-2.5">
              {TIPS.map((tip) => (
                <li key={tip} className="flex gap-2 text-sm text-slate-600">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden /> {tip}
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-2xl border border-indigo-100 bg-indigo-50/60 p-5 text-sm text-indigo-900">
            <p className="font-semibold">What happens next?</p>
            <p className="mt-1 text-indigo-800">
              We read the text on your document automatically, then a verification officer reviews it.
              You'll get a notification as soon as it's approved — or told exactly what to fix.
            </p>
          </div>
        </aside>
      </form>
    </div>
  )
}
