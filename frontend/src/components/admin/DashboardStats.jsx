import { ArrowRight, Inbox } from 'lucide-react'
import { Link } from 'react-router-dom'
import { timeAgo } from '../../utils/format'
import DocumentTypeIcon from '../ui/DocumentTypeIcon'
import EmptyState from '../ui/EmptyState'
import OCRConfidenceBadge from './OCRConfidenceBadge'

/** Documents by type: one aligned bar per row, one hue, figure printed beside each bar. */
export function DocumentsByType({ data = [] }) {
  const max = Math.max(1, ...data.map((d) => d.count))
  const total = data.reduce((sum, d) => sum + d.count, 0)
  return (
    <section className="card p-5">
      <h2 className="font-semibold text-slate-900">Documents by type</h2>
      <p className="text-xs text-slate-500">{total} uploaded in total</p>
      <ul className="mt-5 space-y-4">
        {data.map((d) => (
          <li key={d.type}>
            <div className="mb-1.5 flex items-center justify-between text-sm">
              <span className="flex items-center gap-2 font-medium text-slate-700">
                <DocumentTypeIcon type={d.type} size="sm" /> {d.label}
              </span>
              <span className="font-semibold text-slate-900 tabular">{d.count}</span>
            </div>
            <div className="h-2 rounded-full bg-slate-100" role="img" aria-label={`${d.label}: ${d.count}`}>
              <div className="h-2 rounded-full bg-indigo-500" style={{ width: `${(d.count / max) * 100}%` }} />
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** Oldest pending documents first: what to review next. */
export function ReviewQueue({ items = [] }) {
  return (
    <section className="card">
      <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
        <div>
          <h2 className="font-semibold text-slate-900">Review queue</h2>
          <p className="text-xs text-slate-500">Oldest pending first</p>
        </div>
        <Link to="/admin/documents?status=pending" className="inline-flex items-center gap-1 text-sm font-medium text-indigo-600 hover:text-indigo-700">
          All pending <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
      {items.length === 0 ? (
        <EmptyState icon={Inbox} title="Queue is empty" message="No documents are waiting for review. Nice work!" />
      ) : (
        <ul className="divide-y divide-slate-100">
          {items.map((d) => (
            <li key={d.id}>
              <Link to={`/admin/documents/${d.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-slate-50">
                <DocumentTypeIcon type={d.document_type} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-900">{d.user.full_name}</p>
                  <p className="truncate text-xs text-slate-500">{d.document_type_display} · {timeAgo(d.uploaded_at)}</p>
                </div>
                <OCRConfidenceBadge confidence={d.ocr_confidence} ocrStatus={d.ocr_status} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export function RecentActivity({ items = [] }) {
  return (
    <section className="card">
      <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
        <h2 className="font-semibold text-slate-900">Recent activity</h2>
        <Link to="/admin/activity" className="inline-flex items-center gap-1 text-sm font-medium text-indigo-600 hover:text-indigo-700">
          View logs <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
      {items.length === 0 ? (
        <p className="px-5 py-8 text-center text-sm text-slate-500">No activity yet.</p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {items.map((a) => (
            <li key={a.id} className="flex gap-3 px-5 py-3">
              <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${a.actor_role === 'admin' ? 'bg-slate-700' : 'bg-indigo-400'}`} aria-hidden />
              <div className="min-w-0">
                <p className="text-sm text-slate-700">{a.description}</p>
                <p className="text-xs text-slate-400">{timeAgo(a.created_at)}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
