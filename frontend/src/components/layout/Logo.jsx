import { ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function Logo({ to = '/', light = false, suffix }) {
  return (
    <Link to={to} className="flex items-center gap-2">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
        <ShieldCheck className="h-5 w-5" aria-hidden />
      </span>
      <span className={`text-lg font-bold tracking-tight ${light ? 'text-white' : 'text-slate-900'}`}>
        Doc<span className={light ? 'text-indigo-300' : 'text-indigo-600'}>Verify</span>
      </span>
      {suffix && (
        <span className="rounded-md bg-indigo-100 px-1.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-indigo-700">
          {suffix}
        </span>
      )}
    </Link>
  )
}
