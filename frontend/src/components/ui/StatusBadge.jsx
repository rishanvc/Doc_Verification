import { CheckCircle2, Clock, XCircle } from 'lucide-react'

// Colour + icon + text: status is never shown by colour alone.
const STYLES = {
  pending: { label: 'Pending', icon: Clock, cls: 'bg-amber-50 text-amber-800 ring-amber-200' },
  approved: { label: 'Approved', icon: CheckCircle2, cls: 'bg-emerald-50 text-emerald-800 ring-emerald-200' },
  rejected: { label: 'Rejected', icon: XCircle, cls: 'bg-red-50 text-red-800 ring-red-200' },
}

export default function StatusBadge({ status, size = 'sm' }) {
  const s = STYLES[status] || { label: status, icon: Clock, cls: 'bg-slate-100 text-slate-700 ring-slate-200' }
  const Icon = s.icon
  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full font-medium ring-1 ring-inset ${s.cls}
        ${size === 'lg' ? 'px-3 py-1 text-sm' : 'px-2 py-0.5 text-xs'}`}
    >
      <Icon className={size === 'lg' ? 'h-4 w-4' : 'h-3.5 w-3.5'} aria-hidden />
      {s.label}
    </span>
  )
}
