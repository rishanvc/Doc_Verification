import { ChevronRight, Eye, RefreshCw } from 'lucide-react'
import { Link } from 'react-router-dom'
import { formatDate } from '../../utils/format'
import DocumentTypeIcon from '../ui/DocumentTypeIcon'
import StatusBadge from '../ui/StatusBadge'
import OCRConfidenceBadge, { OCRStatusBadge } from './OCRConfidenceBadge'

/** Table on wide screens, stacked cards below 1280px. */
export default function DocumentTable({ documents, onPreview }) {
  return (
    <>
      {/* Table on wide screens (the sidebar takes 256px) */}
      <div className="hidden overflow-x-auto xl:block">
        <table className="min-w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3">User</th>
              <th className="px-4 py-3">Document</th>
              <th className="px-4 py-3">Uploaded</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">OCR confidence</th>
              <th className="px-4 py-3">Extracted text</th>
              <th className="px-4 py-3"><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {documents.map((d) => (
              <tr key={d.id} className="hover:bg-slate-50/70">
                <td className="max-w-44 px-4 py-3">
                  <p className="truncate font-medium text-slate-900">{d.user.full_name}</p>
                  <p className="truncate text-xs text-slate-500">{d.user.email}</p>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <DocumentTypeIcon type={d.document_type} size="sm" />
                    <div>
                      <p className="whitespace-nowrap font-medium text-slate-800">{d.document_type_display}</p>
                      {d.reupload_count > 0 && (
                        <p className="inline-flex items-center gap-1 whitespace-nowrap text-xs text-slate-500">
                          <RefreshCw className="h-3 w-3" aria-hidden /> Reuploaded {d.reupload_count}×
                        </p>
                      )}
                    </div>
                  </div>
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-slate-600 tabular">{formatDate(d.uploaded_at)}</td>
                <td className="px-4 py-3"><StatusBadge status={d.status} /></td>
                <td className="px-4 py-3"><OCRConfidenceBadge confidence={d.ocr_confidence} ocrStatus={d.ocr_status} /></td>
                <td className="max-w-52 px-4 py-3">
                  {d.extracted_text_preview ? (
                    <button onClick={() => onPreview(d)} className="group flex max-w-full items-center gap-1 text-left text-xs text-slate-500 hover:text-indigo-700">
                      <span className="truncate font-mono">{d.extracted_text_preview}</span>
                      <Eye className="h-3.5 w-3.5 shrink-0 opacity-0 group-hover:opacity-100" aria-label="Preview text" />
                    </button>
                  ) : (
                    <span className="text-xs text-slate-400">—</span>
                  )}
                </td>
                <td className="px-4 py-3 text-right">
                  <Link
                    to={`/admin/documents/${d.id}`}
                    className={`inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold ${
                      d.status === 'pending' ? 'bg-indigo-600 text-white hover:bg-indigo-700' : 'border border-slate-300 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {d.status === 'pending' ? 'Review' : 'View'}
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Cards on phones, tablets and small laptops */}
      <ul className="divide-y divide-slate-100 xl:hidden">
        {documents.map((d) => (
          <li key={d.id}>
            <Link to={`/admin/documents/${d.id}`} className="flex gap-3 px-4 py-4 hover:bg-slate-50">
              <DocumentTypeIcon type={d.document_type} />
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-slate-900">{d.user.full_name}</p>
                    <p className="text-xs text-slate-500">{d.document_type_display} · {formatDate(d.uploaded_at)}</p>
                  </div>
                  <StatusBadge status={d.status} />
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <OCRStatusBadge status={d.ocr_status} />
                  <OCRConfidenceBadge confidence={d.ocr_confidence} ocrStatus={d.ocr_status} />
                  {d.reupload_count > 0 && <span className="text-xs text-slate-500">Reuploaded {d.reupload_count}×</span>}
                </div>
              </div>
              <ChevronRight className="h-5 w-5 shrink-0 self-center text-slate-300" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </>
  )
}
