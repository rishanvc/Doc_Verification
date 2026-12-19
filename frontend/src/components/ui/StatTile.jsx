import { Link } from 'react-router-dom'

const TONES = {
  indigo: 'bg-indigo-50 text-indigo-600',
  sky: 'bg-sky-50 text-sky-600',
  amber: 'bg-amber-50 text-amber-600',
  emerald: 'bg-emerald-50 text-emerald-600',
  red: 'bg-red-50 text-red-600',
  violet: 'bg-violet-50 text-violet-600',
  slate: 'bg-slate-100 text-slate-600',
  orange: 'bg-orange-50 text-orange-600',
}

/** A headline number. The value stays in text colour; the icon chip carries the colour. */
export default function StatTile({ label, value, icon: Icon, tone = 'indigo', hint, to, loading }) {
  const body = (
    <div className="card flex h-full items-start justify-between gap-3 p-5 transition hover:shadow-md">
      <div className="min-w-0">
        <p className="text-sm font-medium text-slate-500">{label}</p>
        {loading ? (
          <div className="mt-2 h-8 w-16 animate-pulse rounded bg-slate-200" />
        ) : (
          <p className="mt-1 text-3xl font-bold text-slate-900">{value ?? 0}</p>
        )}
        {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
      </div>
      {Icon && (
        <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${TONES[tone]}`}>
          <Icon className="h-5 w-5" aria-hidden />
        </span>
      )}
    </div>
  )
  return to ? <Link to={to} className="block">{body}</Link> : body
}
