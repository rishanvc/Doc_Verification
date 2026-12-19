import { ChevronRight, FileStack, Plus } from 'lucide-react'
import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { Link, useSearchParams } from 'react-router-dom'
import Button from '../../components/ui/Button'
import EmptyState from '../../components/ui/EmptyState'
import { FileThumb } from '../../components/ui/FilePreview'
import { Skeleton } from '../../components/ui/Loader'
import PageHeader from '../../components/ui/PageHeader'
import Pagination from '../../components/ui/Pagination'
import StatusBadge from '../../components/ui/StatusBadge'
import { documentService } from '../../services/documentService'
import { PAGE_SIZE } from '../../utils/constants'
import { getErrorMessage } from '../../utils/errors'
import { formatDate, formatFileSize } from '../../utils/format'
import { cleanParams } from '../../utils/params'

const TABS = [
  { value: '', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
]

export default function MyDocuments() {
  const [params, setParams] = useSearchParams()
  const status = params.get('status') || ''
  const page = Number(params.get('page') || 1)
  const [data, setData] = useState(null)
  const [counts, setCounts] = useState(null)

  useEffect(() => {
    documentService.summary().then(setCounts).catch(() => {})
  }, [])

  useEffect(() => {
    let cancelled = false
    documentService
      .list({ status: status || undefined, page, page_size: PAGE_SIZE })
      .then((d) => !cancelled && setData(d))
      .catch((err) => {
        if (cancelled) return
        if (err.response?.status === 404 && page > 1) setParams(cleanParams({ status })) // page no longer exists
        else toast.error(getErrorMessage(err))
      })
    return () => { cancelled = true }
  }, [status, page, setParams])

  const update = (next) => {
    const nextParams = cleanParams({ status, page, ...next })
    if (new URLSearchParams(nextParams).toString() === params.toString()) return // nothing changed
    setData(null)
    setParams(nextParams)
  }

  const countFor = (v) => (counts ? (v ? counts[v] : counts.total) : null)

  return (
    <div>
      <PageHeader title="My Documents" subtitle="Track the verification status of everything you've uploaded."
        actions={<Link to="/upload"><Button icon={Plus}>Upload document</Button></Link>} />

      <div className="card overflow-hidden">
        <div className="flex gap-1 overflow-x-auto border-b border-slate-200 px-3 pt-2" role="tablist">
          {TABS.map((t) => (
            <button
              key={t.value}
              role="tab"
              aria-selected={status === t.value}
              onClick={() => update({ status: t.value, page: 1 })}
              className={`flex shrink-0 items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-medium transition ${
                status === t.value ? 'border-indigo-600 text-indigo-700' : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              {t.label}
              {countFor(t.value) !== null && (
                <span className={`rounded-full px-2 py-0.5 text-xs tabular ${status === t.value ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-100 text-slate-600'}`}>
                  {countFor(t.value)}
                </span>
              )}
            </button>
          ))}
        </div>

        {data === null ? (
          <div className="space-y-3 p-5">{[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-16" />)}</div>
        ) : data.results.length === 0 ? (
          <EmptyState icon={FileStack} title={status ? `No ${status} documents` : 'No documents yet'}
            message={status ? 'Try another tab.' : 'Upload your first document to start verification.'}
            action={!status && <Link to="/upload"><Button icon={Plus}>Upload document</Button></Link>} />
        ) : (
          <>
            <ul className="divide-y divide-slate-100">
              {data.results.map((d) => (
                <li key={d.id}>
                  <Link to={`/documents/${d.id}`} className="flex items-center gap-4 px-4 py-4 hover:bg-slate-50 sm:px-5">
                    <FileThumb documentId={d.id} fileType={d.file_type} />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-semibold text-slate-900">{d.document_type_display}</p>
                        <StatusBadge status={d.status} />
                      </div>
                      <p className="mt-0.5 truncate text-sm text-slate-500">
                        {d.original_filename} · {formatFileSize(d.file_size)}
                      </p>
                      <p className="text-xs text-slate-400">
                        Uploaded {formatDate(d.uploaded_at)}
                        {d.reupload_count > 0 && ` · reuploaded ${d.reupload_count}×`}
                      </p>
                      {d.status === 'rejected' && d.reject_reason && (
                        <p className="mt-1 line-clamp-1 text-sm text-red-700">Reason: {d.reject_reason}</p>
                      )}
                    </div>
                    <ChevronRight className="h-5 w-5 shrink-0 text-slate-300" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
            <Pagination page={page} totalPages={data.total_pages} count={data.count} pageSize={PAGE_SIZE}
              onPageChange={(p) => update({ page: p })} noun="documents" />
          </>
        )}
      </div>
    </div>
  )
}
