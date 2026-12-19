import { ArrowRight, BellRing, BookUser, CheckCircle2, CreditCard, Fingerprint, GraduationCap, Lock, ScanText, Upload } from 'lucide-react'
import { Link } from 'react-router-dom'
import Logo from '../components/layout/Logo'
import Button from '../components/ui/Button'
import { homeFor, useAuth } from '../context/AuthContext'

const STEPS = [
  { icon: Upload, title: 'Upload', text: 'Add a photo or PDF of your document and the details printed on it.' },
  { icon: ScanText, title: 'OCR reads it', text: 'Text is extracted automatically to speed up the officer’s check.' },
  { icon: CheckCircle2, title: 'Officer reviews', text: 'A verification officer compares the document with your details.' },
  { icon: BellRing, title: 'You’re notified', text: 'Approved — or a clear reason and a one-click reupload.' },
]

const TYPES = [
  { icon: Fingerprint, label: 'Aadhaar Card' },
  { icon: CreditCard, label: 'PAN Card' },
  { icon: BookUser, label: 'Passport' },
  { icon: GraduationCap, label: 'Degree Certificate' },
]

export default function Home() {
  const { user } = useAuth()

  return (
    <div className="min-h-screen bg-white">
      <header className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Logo />
        <nav className="flex items-center gap-2">
          {user ? (
            <Link to={homeFor(user)}><Button icon={ArrowRight}>Go to dashboard</Button></Link>
          ) : (
            <>
              <Link to="/login" className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100">Log in</Link>
              <Link to="/register"><Button>Get started</Button></Link>
            </>
          )}
        </nav>
      </header>

      <section className="relative overflow-hidden">
        <div className="absolute inset-x-0 top-0 -z-10 h-128 bg-linear-to-b from-indigo-50 to-white" aria-hidden />
        <div className="mx-auto max-w-6xl px-4 pb-16 pt-14 text-center sm:px-6 sm:pt-20">
          <span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-xs font-medium text-indigo-700 shadow-sm ring-1 ring-indigo-100">
            <Lock className="h-3.5 w-3.5" aria-hidden /> Private, secure document storage
          </span>
          <h1 className="mx-auto mt-6 max-w-3xl text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
            Document verification, <span className="text-indigo-600">without the waiting room.</span>
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg text-slate-600">
            Upload your identity documents once, follow every step of the review, and get notified the moment they're verified.
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link to={user ? homeFor(user) : '/register'}><Button size="lg" icon={ArrowRight}>{user ? 'Open dashboard' : 'Create free account'}</Button></Link>
            {!user && <Link to="/login"><Button size="lg" variant="secondary">I already have an account</Button></Link>}
          </div>
          <div className="mx-auto mt-12 grid max-w-3xl grid-cols-2 gap-3 sm:grid-cols-4">
            {TYPES.map(({ icon: Icon, label }) => (
              <div key={label} className="flex flex-col items-center gap-2 rounded-2xl border border-slate-200 bg-white px-3 py-5 shadow-sm">
                <Icon className="h-6 w-6 text-indigo-600" aria-hidden />
                <span className="text-sm font-medium text-slate-700">{label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-slate-100 bg-slate-50 py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <h2 className="text-center text-2xl font-bold text-slate-900">How it works</h2>
          <ol className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map(({ icon: Icon, title, text }, i) => (
              <li key={title} className="card p-6">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white"><Icon className="h-5 w-5" aria-hidden /></span>
                  <span className="text-sm font-semibold text-indigo-600">Step {i + 1}</span>
                </div>
                <h3 className="mt-4 font-semibold text-slate-900">{title}</h3>
                <p className="mt-1 text-sm text-slate-600">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <footer className="border-t border-slate-200 py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 text-sm text-slate-500 sm:flex-row sm:px-6">
          <p>© {new Date().getFullYear()} DocVerify</p>
          <Link to="/admin/login" className="hover:text-slate-700">Admin login</Link>
        </div>
      </footer>
    </div>
  )
}
