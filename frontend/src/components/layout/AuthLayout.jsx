import { CheckCircle2, ScanText, ShieldCheck } from 'lucide-react'
import Logo from './Logo'

const POINTS = [
  { icon: ShieldCheck, text: 'Your documents are stored privately and only shown to verification officers.' },
  { icon: ScanText, text: 'OCR reads your document so officers can verify it faster.' },
  { icon: CheckCircle2, text: 'Track every step: pending, approved or rejected with a clear reason.' },
]

/** Split screen used by all login / register pages. */
export default function AuthLayout({ title, subtitle, children, variant = 'user' }) {
  const admin = variant === 'admin'
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className={`relative hidden flex-col justify-between overflow-hidden p-12 lg:flex ${admin ? 'bg-slate-900' : 'bg-indigo-600'}`}>
        <div className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-white/10" aria-hidden />
        <div className="absolute -bottom-32 -left-16 h-80 w-80 rounded-full bg-white/5" aria-hidden />
        <Logo light />
        <div className="relative">
          <h2 className="text-3xl font-bold leading-tight text-white">
            {admin ? 'Verification Officer Panel' : 'Get your documents verified, fast.'}
          </h2>
          <p className={`mt-3 text-base ${admin ? 'text-slate-400' : 'text-indigo-100'}`}>
            {admin
              ? 'Review uploads with OCR assistance, approve or reject with reasons, and keep a full audit trail.'
              : 'Upload your Aadhaar, PAN, Passport or Degree Certificate and follow its verification in real time.'}
          </p>
          <ul className="mt-8 space-y-4">
            {POINTS.map(({ icon: Icon, text }) => (
              <li key={text} className="flex gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/15">
                  <Icon className="h-4 w-4 text-white" aria-hidden />
                </span>
                <span className={`text-sm ${admin ? 'text-slate-300' : 'text-indigo-50'}`}>{text}</span>
              </li>
            ))}
          </ul>
        </div>
        <p className={`relative text-xs ${admin ? 'text-slate-500' : 'text-indigo-200'}`}>© {new Date().getFullYear()} DocVerify</p>
      </div>

      <div className="flex items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <Logo suffix={admin ? 'Admin' : undefined} />
          </div>
          <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
          {subtitle && <p className="mt-1.5 text-sm text-slate-500">{subtitle}</p>}
          <div className="mt-8">{children}</div>
        </div>
      </div>
    </div>
  )
}
