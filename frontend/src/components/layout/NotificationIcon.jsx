import { Bell, CheckCircle2, FileUp, Inbox, PartyPopper, XCircle } from 'lucide-react'

// When you add new notification types on the backend (e.g. payments), add an icon here.
const MAP = {
  welcome: { icon: PartyPopper, cls: 'bg-indigo-100 text-indigo-600' },
  document_submitted: { icon: FileUp, cls: 'bg-sky-100 text-sky-600' },
  document_approved: { icon: CheckCircle2, cls: 'bg-emerald-100 text-emerald-600' },
  document_rejected: { icon: XCircle, cls: 'bg-red-100 text-red-600' },
  new_submission: { icon: Inbox, cls: 'bg-amber-100 text-amber-700' },
}

export function NotificationIcon({ type }) {
  const { icon: Icon, cls } = MAP[type] || { icon: Bell, cls: 'bg-slate-100 text-slate-600' }
  return (
    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${cls}`}>
      <Icon className="h-4 w-4" aria-hidden />
    </span>
  )
}
