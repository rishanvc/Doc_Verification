import { RefreshCw } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import DashboardCards from '../../components/admin/DashboardCards'
import { DocumentsByType, RecentActivity, ReviewQueue } from '../../components/admin/DashboardStats'
import Button from '../../components/ui/Button'
import { Skeleton } from '../../components/ui/Loader'
import PageHeader from '../../components/ui/PageHeader'
import { useAuth } from '../../context/AuthContext'
import { adminService } from '../../services/adminService'
import { getErrorMessage } from '../../utils/errors'

export default function AdminDashboard() {
  const { user } = useAuth()
  const [stats, setStats] = useState(null)
  const [refreshing, setRefreshing] = useState(false)

  const load = useCallback(async () => {
    try {
      setStats(await adminService.dashboard())
    } catch (err) {
      toast.error(getErrorMessage(err))
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    adminService.dashboard().then((d) => !cancelled && setStats(d)).catch((err) => toast.error(getErrorMessage(err)))
    return () => { cancelled = true }
  }, [])

  const refresh = async () => {
    setRefreshing(true)
    await load()
    setRefreshing(false)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        subtitle={`Welcome back, ${user.full_name.split(' ')[0]}. Here's the verification overview.`}
        actions={<Button variant="secondary" icon={RefreshCw} onClick={refresh} loading={refreshing}>Refresh</Button>}
      />

      <DashboardCards stats={stats} loading={!stats} />

      {stats ? (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <ReviewQueue items={stats.review_queue} />
            <RecentActivity items={stats.recent_activity} />
          </div>
          <DocumentsByType data={stats.documents_by_type} />
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <Skeleton className="h-80 lg:col-span-2" />
          <Skeleton className="h-80" />
        </div>
      )}
    </div>
  )
}
