import { BellOff, CheckCheck, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { useNavigate } from 'react-router-dom'
import { NotificationIcon } from '../components/layout/NotificationIcon'
import Button from '../components/ui/Button'
import EmptyState from '../components/ui/EmptyState'
import { Skeleton } from '../components/ui/Loader'
import PageHeader from '../components/ui/PageHeader'
import Pagination from '../components/ui/Pagination'
import { notificationService } from '../services/notificationService'
import { PAGE_SIZE } from '../utils/constants'
import { getErrorMessage } from '../utils/errors'
import { formatDateTime, timeAgo } from '../utils/format'

/** Shared by users (/notifications) and admins (/admin/notifications). */
export default function Notifications() {
  const navigate = useNavigate()
  const [filter, setFilter] = useState('all')
  const [page, setPage] = useState(1)
  const [data, setData] = useState(null)
  const [reloadKey, setReloadKey] = useState(0)

  const reload = useCallback(() => {
    window.dispatchEvent(new Event('notifications:changed')) // refresh the bell badge
    setReloadKey((k) => k + 1)
  }, [])

  useEffect(() => {
    let cancelled = false
    notificationService
      .list({ page, page_size: PAGE_SIZE, is_read: filter === 'unread' ? false : undefined })
      .then((d) => !cancelled && setData(d))
      .catch((err) => !cancelled && toast.error(getErrorMessage(err)))
    return () => { cancelled = true }
  }, [page, filter, reloadKey])

  const changeFilter = (f) => {
    if (f === filter) return
    setData(null)
    setFilter(f)
    setPage(1)
  }

  const open = async (n) => {
    if (!n.is_read) {
      await notificationService.markRead(n.id).catch(() => {})
      window.dispatchEvent(new Event('notifications:changed'))
    }
    if (n.link) navigate(n.link)
    else reload()
  }

  const markAll = async () => {
    await notificationService.markAllRead()
    toast.success('All notifications marked as read')
    reload()
  }

  const clearRead = async () => {
    await notificationService.clearRead()
    toast.success('Read notifications cleared')
    setPage(1)
    reload()
  }

  return (
    <div>
      <PageHeader
        title="Notifications"
        subtitle="Updates about your documents and account."
        actions={
          <>
            <Button variant="secondary" size="sm" icon={CheckCheck} onClick={markAll}>Mark all read</Button>
            <Button variant="secondary" size="sm" icon={Trash2} onClick={clearRead}>Clear read</Button>
          </>
        }
      />
      <div className="card overflow-hidden">
        <div className="flex gap-1 border-b border-slate-200 px-3 pt-2" role="tablist">
          {['all', 'unread'].map((f) => (
            <button
              key={f}
              role="tab"
              aria-selected={filter === f}
              onClick={() => changeFilter(f)}
              className={`border-b-2 px-3 py-2.5 text-sm font-medium capitalize ${
                filter === f ? 'border-indigo-600 text-indigo-700' : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
        {data === null ? (
          <div className="space-y-3 p-5">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-16" />)}</div>
        ) : data.results.length === 0 ? (
          <EmptyState icon={BellOff} title={filter === 'unread' ? 'No unread notifications' : 'No notifications yet'}
            message="We'll let you know when something changes." />
        ) : (
          <>
            <ul className="divide-y divide-slate-100">
              {data.results.map((n) => (
                <li key={n.id}>
                  <button onClick={() => open(n)} className={`flex w-full gap-4 px-4 py-4 text-left hover:bg-slate-50 sm:px-5 ${n.is_read ? '' : 'bg-indigo-50/40'}`}>
                    <NotificationIcon type={n.type} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-3">
                        <p className={`text-sm ${n.is_read ? 'text-slate-700' : 'font-semibold text-slate-900'}`}>{n.title}</p>
                        <span className="shrink-0 text-xs text-slate-400" title={formatDateTime(n.created_at)}>{timeAgo(n.created_at)}</span>
                      </div>
                      <p className="mt-0.5 text-sm text-slate-500">{n.message}</p>
                    </div>
                    {!n.is_read && <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-indigo-600" aria-label="Unread" />}
                  </button>
                </li>
              ))}
            </ul>
            <Pagination page={page} totalPages={data.total_pages} count={data.count} pageSize={PAGE_SIZE}
              onPageChange={(p) => { setData(null); setPage(p) }} noun="notifications" />
          </>
        )}
      </div>
    </div>
  )
}
