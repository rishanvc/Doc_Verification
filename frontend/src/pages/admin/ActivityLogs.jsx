import { Activity, Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { Link } from 'react-router-dom'
import EmptyState from '../../components/ui/EmptyState'
import { Skeleton } from '../../components/ui/Loader'
import PageHeader from '../../components/ui/PageHeader'
import Pagination from '../../components/ui/Pagination'
import { useDebounce } from '../../hooks/useDebounce'
import { adminService } from '../../services/adminService'
import { PAGE_SIZE } from '../../utils/constants'
import { getErrorMessage } from '../../utils/errors'
import { formatDate, formatTime } from '../../utils/format'

const TABS = [
  { value: '', label: 'All activity' },
  { value: 'user', label: 'User actions' },
  { value: 'admin', label: 'Admin actions' },
]

const ACTION_TONE = {
  document_approved: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  document_rejected: 'bg-red-50 text-red-800 ring-red-200',
  document_uploaded: 'bg-sky-50 text-sky-800 ring-sky-200',
  document_reuploaded: 'bg-amber-50 text-amber-800 ring-amber-200',
}

export default function ActivityLogs() {
  const [actorRole, setActorRole] = useState('')
  const [action, setAction] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [search, setSearch] = useState('')
  const debounced = useDebounce(search)
  const [page, setPage] = useState(1)
  const [actions, setActions] = useState([])
  const [data, setData] = useState(null)

  useEffect(() => {
    adminService.activityActions().then(setActions).catch(() => {})
  }, [])

  const key = [actorRole, action, dateFrom, dateTo, debounced, page].join('|')
  useEffect(() => {
    let cancelled = false
    adminService
      .activityLogs({
        actor_role: actorRole || undefined,
        action: action || undefined,
        date_from: dateFrom || undefined,
        date_to: dateTo || undefined,
        search: debounced || undefined,
        page,
        page_size: PAGE_SIZE,
      })
      .then((d) => !cancelled && setData({ ...d, key }))
      .catch((err) => !cancelled && toast.error(getErrorMessage(err)))
    return () => { cancelled = true }
  }, [actorRole, action, dateFrom, dateTo, debounced, page, key])

  const withReset = (setter) => (value) => { setter(value); setPage(1) }
  const loading = !data || data.key !== key

  return (
    <div>
      <PageHeader title="Activity logs" subtitle="An audit trail of everything users and admins have done." />
      <div className="card overflow-hidden">
        <div className="flex gap-1 overflow-x-auto border-b border-slate-200 px-3 pt-2" role="tablist">
          {TABS.map((t) => (
            <button key={t.value} role="tab" aria-selected={actorRole === t.value} onClick={() => withReset(setActorRole)(t.value)}
              className={`shrink-0 border-b-2 px-3 py-2.5 text-sm font-medium ${actorRole === t.value ? 'border-indigo-600 text-indigo-700' : 'border-transparent text-slate-500 hover:text-slate-800'}`}>
              {t.label}
            </button>
          ))}
        </div>
        <div className="grid gap-3 border-b border-slate-200 p-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative sm:col-span-2 lg:col-span-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden />
            <input type="search" className="input pl-9" placeholder="Search description or user…" value={search}
              onChange={(e) => withReset(setSearch)(e.target.value)} aria-label="Search logs" />
          </div>
          <select className="input" value={action} onChange={(e) => withReset(setAction)(e.target.value)} aria-label="Action">
            <option value="">All actions</option>
            {actions.map((a) => <option key={a.value} value={a.value}>{a.label}</option>)}
          </select>
          <input type="date" className="input" value={dateFrom} max={dateTo || undefined} onChange={(e) => withReset(setDateFrom)(e.target.value)} aria-label="From date" />
          <input type="date" className="input" value={dateTo} min={dateFrom || undefined} onChange={(e) => withReset(setDateTo)(e.target.value)} aria-label="To date" />
        </div>

        {loading ? (
          <div className="space-y-3 p-4">{[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-12" />)}</div>
        ) : data.results.length === 0 ? (
          <EmptyState icon={Activity} title="No activity found" message="Try different filters." />
        ) : (
          <>
            <ul className="divide-y divide-slate-100">
              {data.results.map((log) => (
                <li key={log.id} className="flex flex-col gap-2 px-4 py-3.5 sm:flex-row sm:items-center sm:gap-4 sm:px-5">
                  <div className="w-28 shrink-0 text-xs text-slate-500 tabular">
                    <p className="font-medium text-slate-700">{formatTime(log.created_at)}</p>
                    <p>{formatDate(log.created_at)}</p>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-slate-800">{log.description}</p>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className={`rounded-full px-2 py-0.5 font-medium ring-1 ring-inset ${ACTION_TONE[log.action] || 'bg-slate-50 text-slate-700 ring-slate-200'}`}>
                        {log.action_display}
                      </span>
                      <span className={`rounded-full px-2 py-0.5 font-medium ${log.actor_role === 'admin' ? 'bg-slate-900 text-white' : 'bg-indigo-50 text-indigo-700'}`}>
                        {log.actor_role || 'system'}
                      </span>
                      {log.actor_email && <span className="truncate">{log.actor_email}</span>}
                      {log.ip_address && <span className="hidden font-mono sm:inline">· {log.ip_address}</span>}
                    </div>
                  </div>
                  {log.document && (
                    <Link to={`/admin/documents/${log.document}`} className="shrink-0 text-xs font-semibold text-indigo-600 hover:text-indigo-700">
                      View document →
                    </Link>
                  )}
                </li>
              ))}
            </ul>
            <Pagination page={page} totalPages={data.total_pages} count={data.count} pageSize={PAGE_SIZE} onPageChange={setPage} noun="entries" />
          </>
        )}
      </div>
    </div>
  )
}
