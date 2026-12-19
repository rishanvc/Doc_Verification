import { ArrowRight, CheckCircle2, Clock, FileStack, Plus, XCircle } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Button from '../../components/ui/Button'
import DocumentTypeIcon from '../../components/ui/DocumentTypeIcon'
import EmptyState from '../../components/ui/EmptyState'
import { Skeleton } from '../../components/ui/Loader'
import StatTile from '../../components/ui/StatTile'
import StatusBadge from '../../components/ui/StatusBadge'
import { useAuth } from '../../context/AuthContext'
import { activityService, documentService } from '../../services/documentService'
import { formatDate, formatTime, timeAgo } from '../../utils/format'

export default function Dashboard() {
  const { user } = useAuth()
  const [summary, setSummary] = useState(null)
  const [recent, setRecent] = useState(null)
  const [activity, setActivity] = useState(null)

  useEffect(() => {
    documentService.summary().then(setSummary).catch(() => setSummary({}))
    documentService.list({ page_size: 5 }).then((d) => setRecent(d.results)).catch(() => setRecent([]))
    activityService.mine({ page_size: 6 }).then((d) => setActivity(d.results)).catch(() => setActivity([]))
  }, [])

  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{greeting}, {user.full_name.split(' ')[0]} 👋</h1>
          <p className="mt-1 text-sm text-slate-500">Here's where your document verification stands.</p>
        </div>
        <Link to="/upload"><Button icon={Plus}>Upload document</Button></Link>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatTile label="Total documents" value={summary?.total} icon={FileStack} tone="indigo" loading={!summary} to="/documents" />
        <StatTile label="Pending" value={summary?.pending} icon={Clock} tone="amber" loading={!summary} to="/documents?status=pending" />
        <StatTile label="Approved" value={summary?.approved} icon={CheckCircle2} tone="emerald" loading={!summary} to="/documents?status=approved" />
        <StatTile label="Rejected" value={summary?.rejected} icon={XCircle} tone="red" loading={!summary} to="/documents?status=rejected" />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="card lg:col-span-2">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h2 className="font-semibold text-slate-900">Recent documents</h2>
            <Link to="/documents" className="inline-flex items-center gap-1 text-sm font-medium text-indigo-600 hover:text-indigo-700">
              View all <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          {recent === null ? (
            <div className="space-y-3 p-5">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-14" />)}</div>
          ) : recent.length === 0 ? (
            <EmptyState title="No documents yet" message="Upload your first document to start verification."
              action={<Link to="/upload"><Button icon={Plus}>Upload document</Button></Link>} />
          ) : (
            <ul className="divide-y divide-slate-100">
              {recent.map((d) => (
                <li key={d.id}>
                  <Link to={`/documents/${d.id}`} className="flex items-center gap-4 px-5 py-3.5 hover:bg-slate-50">
                    <DocumentTypeIcon type={d.document_type} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-900">{d.document_type_display}</p>
                      <p className="text-xs text-slate-500">Uploaded {formatDate(d.uploaded_at)}</p>
                    </div>
                    <StatusBadge status={d.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="space-y-6">
          {summary?.remaining_types?.length > 0 && (
            <section className="card p-5">
              <h2 className="font-semibold text-slate-900">Still to verify</h2>
              <p className="mt-0.5 text-xs text-slate-500">Documents you haven't uploaded yet</p>
              <ul className="mt-4 space-y-2">
                {summary.remaining_types.map((t) => (
                  <li key={t.value}>
                    <Link to={`/upload?type=${t.value}`} className="flex items-center gap-3 rounded-lg border border-slate-200 p-2.5 hover:border-indigo-300 hover:bg-indigo-50/40">
                      <DocumentTypeIcon type={t.value} size="sm" />
                      <span className="flex-1 text-sm font-medium text-slate-700">{t.label}</span>
                      <Plus className="h-4 w-4 text-slate-400" />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="card p-5">
            <h2 className="font-semibold text-slate-900">Recent activity</h2>
            {activity === null ? (
              <div className="mt-4 space-y-3">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-8" />)}</div>
            ) : activity.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">No activity yet.</p>
            ) : (
              <ul className="mt-4 space-y-3">
                {activity.map((a) => (
                  <li key={a.id} className="flex gap-3">
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-indigo-400" aria-hidden />
                    <div className="min-w-0">
                      <p className="text-sm text-slate-700">{a.action_display}</p>
                      <p className="text-xs text-slate-400" title={formatTime(a.created_at)}>{timeAgo(a.created_at)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  )
}
