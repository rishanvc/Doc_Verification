import { BookUser, CreditCard, Fingerprint, GraduationCap, FileText } from 'lucide-react'

const ICONS = {
  aadhaar: { icon: Fingerprint, cls: 'bg-orange-50 text-orange-600' },
  pan: { icon: CreditCard, cls: 'bg-sky-50 text-sky-600' },
  passport: { icon: BookUser, cls: 'bg-indigo-50 text-indigo-600' },
  degree_certificate: { icon: GraduationCap, cls: 'bg-emerald-50 text-emerald-600' },
}

export default function DocumentTypeIcon({ type, size = 'md' }) {
  const { icon: Icon, cls } = ICONS[type] || { icon: FileText, cls: 'bg-slate-100 text-slate-600' }
  const box = size === 'lg' ? 'h-12 w-12' : size === 'sm' ? 'h-8 w-8' : 'h-10 w-10'
  const ico = size === 'lg' ? 'h-6 w-6' : size === 'sm' ? 'h-4 w-4' : 'h-5 w-5'
  return (
    <div className={`flex ${box} shrink-0 items-center justify-center rounded-xl ${cls}`}>
      <Icon className={ico} aria-hidden />
    </div>
  )
}
