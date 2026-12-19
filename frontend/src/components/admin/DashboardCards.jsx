import { CheckCircle2, Clock, FileStack, RefreshCw, ScanText, ShieldAlert, Users, XCircle, FileWarning } from 'lucide-react'
import StatTile from '../ui/StatTile'

/** KPI row: one tile per headline number. Each tile links to the matching filtered list. */
export default function DashboardCards({ stats, loading }) {
  const s = stats || {}
  const cards = [
    { label: 'Total Users', value: s.total_users, icon: Users, tone: 'violet', to: '/admin/users' },
    { label: 'Total Documents', value: s.total_documents, icon: FileStack, tone: 'indigo', to: '/admin/documents' },
    { label: 'Pending', value: s.pending_documents, icon: Clock, tone: 'amber', to: '/admin/documents?status=pending', hint: 'Waiting for review' },
    { label: 'Approved', value: s.approved_documents, icon: CheckCircle2, tone: 'emerald', to: '/admin/documents?status=approved' },
    { label: 'Rejected', value: s.rejected_documents, icon: XCircle, tone: 'red', to: '/admin/documents?status=rejected' },
    { label: 'OCR Processed', value: s.ocr_processed, icon: ScanText, tone: 'sky', to: '/admin/documents?ocr_status=success' },
    { label: 'OCR Failed', value: s.ocr_failed, icon: FileWarning, tone: 'red', to: '/admin/documents?ocr_status=failed', hint: 'No readable text' },
    { label: 'Low Confidence', value: s.low_confidence, icon: ShieldAlert, tone: 'orange', to: '/admin/documents?low_confidence=true', hint: 'OCR below 70%' },
    { label: 'Reuploaded', value: s.reuploaded, icon: RefreshCw, tone: 'slate', to: '/admin/documents?reuploaded=true' },
  ]
  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-3">
      {cards.map((c) => (
        <StatTile key={c.label} {...c} loading={loading} />
      ))}
    </div>
  )
}
