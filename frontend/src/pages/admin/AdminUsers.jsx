import { BadgeCheck, Search, UserCheck, UserX, Users } from 'lucide-react'
import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import Avatar from '../../components/ui/Avatar'
import EmptyState from '../../components/ui/EmptyState'
import { Skeleton } from '../../components/ui/Loader'
import { ConfirmModal } from '../../components/ui/Modal'
import PageHeader from '../../components/ui/PageHeader'
import Pagination from '../../components/ui/Pagination'
import { useAuth } from '../../context/AuthContext'
import { useDebounce } from '../../hooks/useDebounce'
import { adminService } from '../../services/adminService'
import { PAGE_SIZE } from '../../utils/constants'
import { getErrorMessage } from '../../utils/errors'
import { formatDate } from '../../utils/format'

function RoleBadge({ role }) {
  return role === 'admin' ? (
    <span className="rounded-full bg-slate-900 px-2 py-0.5 text-xs font-medium text-white">Admin</span>
  ) : (
    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">User</span>
  )
}

function ActiveBadge({ active }) {
  return active ? (
    <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700"><UserCheck className="h-3.5 w-3.5" aria-hidden /> Active</span>
  ) : (
    <span className="inline-flex items-center gap-1 text-xs font-medium text-red-700"><UserX className="h-3.5 w-3.5" aria-hidden /> Blocked</span>
  )
}

export default function AdminUsers() {
  const { user: me } = useAuth()
  const [search, setSearch] = useState('')
  const debounced = useDebounce(search)
  const [role, setRole] = useState('')
  const [page, setPage] = useState(1)
  const [data, setData] = useState(null)
  const [reload, setReload] = useState(0)
  const [target, setTarget] = useState(null)
  const [saving, setSaving] = useState(false)

  const key = `${debounced}|${role}|${page}|${reload}`
  useEffect(() => {
    let cancelled = false
    adminService
      .users({ search: debounced || undefined, role: role || undefined, page, page_size: PAGE_SIZE })
      .then((d) => !cancelled && setData({ ...d, key }))
      .catch((err) => !cancelled && toast.error(getErrorMessage(err)))
    return () => { cancelled = true }
  }, [debounced, role, page, reload, key])

  const toggleActive = async () => {
    setSaving(true)
    try {
      const res = await adminService.setUserActive(target.id, !target.is_active)
      toast.success(res.message)
      setTarget(null)
      setReload((r) => r + 1)
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  const loading = !data || data.key !== key

  return (
    <div>
      <PageHeader title="Users" subtitle="Everyone registered on DocVerify." />
      <div className="card overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden />
            <input type="search" className="input pl-9" placeholder="Search by name, email or phone…" value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1) }} aria-label="Search users" />
          </div>
          <select className="input sm:w-44" value={role} onChange={(e) => { setRole(e.target.value); setPage(1) }} aria-label="Role">
            <option value="">All roles</option>
            <option value="user">Users</option>
            <option value="admin">Admins</option>
          </select>
        </div>

        {loading ? (
          <div className="space-y-3 p-4">{[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-14" />)}</div>
        ) : data.results.length === 0 ? (
          <EmptyState icon={Users} title="No users found" message="Try a different search." />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-4 py-3">User</th>
                    <th className="px-4 py-3">Role</th>
                    <th className="hidden px-4 py-3 md:table-cell">Documents</th>
                    <th className="hidden px-4 py-3 lg:table-cell">Joined</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3"><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.results.map((u) => (
                    <tr key={u.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <Avatar user={u} size="sm" />
                          <div className="min-w-0">
                            <p className="flex items-center gap-1 truncate font-medium text-slate-900">
                              {u.full_name}
                              {u.is_email_verified && <BadgeCheck className="h-4 w-4 shrink-0 text-emerald-600" aria-label="Email verified" />}
                            </p>
                            <p className="truncate text-xs text-slate-500">{u.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3"><RoleBadge role={u.role} /></td>
                      <td className="hidden px-4 py-3 text-slate-600 tabular md:table-cell">
                        {u.total_documents} total · {u.approved_documents} approved · {u.pending_documents} pending
                      </td>
                      <td className="hidden whitespace-nowrap px-4 py-3 text-slate-600 tabular lg:table-cell">{formatDate(u.date_joined)}</td>
                      <td className="px-4 py-3"><ActiveBadge active={u.is_active} /></td>
                      <td className="px-4 py-3 text-right">
                        {u.id !== me.id && (
                          <button
                            onClick={() => setTarget(u)}
                            className={`whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                              u.is_active ? 'border-red-200 text-red-600 hover:bg-red-50' : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                            }`}
                          >
                            {u.is_active ? 'Block' : 'Unblock'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={page} totalPages={data.total_pages} count={data.count} pageSize={PAGE_SIZE} onPageChange={setPage} noun="users" />
          </>
        )}
      </div>

      <ConfirmModal
        open={Boolean(target)}
        onClose={() => setTarget(null)}
        onConfirm={toggleActive}
        loading={saving}
        variant={target?.is_active ? 'danger' : 'primary'}
        title={target?.is_active ? `Block ${target?.full_name}?` : `Unblock ${target?.full_name}?`}
        confirmText={target?.is_active ? 'Block user' : 'Unblock user'}
        message={target?.is_active ? 'They will be logged out and unable to sign in until unblocked.' : 'They will be able to sign in again.'}
      />
    </div>
  )
}
