import { CheckCircle2, Clock, RefreshCw, Upload, XCircle } from 'lucide-react'
import { formatDateTime } from '../../utils/format'

/** Uploaded -> Under review -> Approved / Rejected */
export default function StatusTimeline({ doc }) {
  const decided = doc.status !== 'pending'
  const steps = [
    { icon: Upload, title: 'Uploaded', time: doc.uploaded_at, done: true,
      note: doc.reupload_count ? `Reuploaded ${doc.reupload_count} time${doc.reupload_count > 1 ? 's' : ''}` : null },
    { icon: Clock, title: 'Under review', time: null, done: decided, current: !decided,
      note: decided ? null : 'A verification officer will review it soon.' },
    decided
      ? doc.status === 'approved'
        ? { icon: CheckCircle2, title: 'Approved', time: doc.reviewed_at, done: true, tone: 'emerald' }
        : { icon: XCircle, title: 'Rejected', time: doc.reviewed_at, done: true, tone: 'red' }
      : { icon: CheckCircle2, title: 'Decision', time: null, done: false },
  ]

  return (
    <ol className="space-y-0">
      {steps.map((s, i) => {
        const Icon = s.icon
        const color = s.tone === 'red' ? 'bg-red-600' : s.tone === 'emerald' ? 'bg-emerald-600' : s.done ? 'bg-indigo-600' : s.current ? 'bg-amber-500' : 'bg-slate-300'
        return (
          <li key={s.title} className="relative flex gap-3 pb-6 last:pb-0">
            {i < steps.length - 1 && (
              <span className={`absolute left-4 top-8 h-[calc(100%-2rem)] w-0.5 ${s.done ? 'bg-indigo-200' : 'bg-slate-200'}`} aria-hidden />
            )}
            <span className={`relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white ${color}`}>
              {s.current ? <RefreshCw className="h-4 w-4 animate-spin [animation-duration:3s]" aria-hidden /> : <Icon className="h-4 w-4" aria-hidden />}
            </span>
            <div className="pt-1">
              <p className={`text-sm font-semibold ${s.done || s.current ? 'text-slate-900' : 'text-slate-400'}`}>{s.title}</p>
              {s.time && <p className="text-xs text-slate-500">{formatDateTime(s.time)}</p>}
              {s.note && <p className="text-xs text-slate-500">{s.note}</p>}
            </div>
          </li>
        )
      })}
    </ol>
  )
}
