import { Activity, Bell, FileSearch, LayoutDashboard, Menu, UserRound, Users, X } from 'lucide-react'
import { useState } from 'react'
import { NavLink } from 'react-router-dom'
import Logo from '../layout/Logo'
import NotificationBell from '../layout/NotificationBell'
import UserMenu from '../layout/UserMenu'

const LINKS = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/admin/documents', label: 'Documents', icon: FileSearch },
  { to: '/admin/users', label: 'Users', icon: Users },
  { to: '/admin/activity', label: 'Activity Logs', icon: Activity },
  { to: '/admin/notifications', label: 'Notifications', icon: Bell },
  { to: '/admin/profile', label: 'Profile', icon: UserRound },
]

const linkCls = ({ isActive }) =>
  `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
    isActive ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-300 hover:bg-slate-800 hover:text-white'
  }`

function NavLinks({ onNavigate }) {
  return (
    <nav className="space-y-1">
      {LINKS.map(({ to, label, icon: Icon }) => (
        <NavLink key={to} to={to} className={linkCls} onClick={onNavigate}>
          <Icon className="h-5 w-5" aria-hidden /> {label}
        </NavLink>
      ))}
    </nav>
  )
}

/** Sidebar on desktop, top bar + slide-in drawer on mobile. */
export default function AdminNavbar() {
  const [open, setOpen] = useState(false)

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col bg-slate-900 px-4 py-5 lg:flex">
        <div className="mb-8 px-2">
          <Logo to="/admin/dashboard" light suffix="Admin" />
        </div>
        <NavLinks />
        <p className="mt-auto px-3 text-xs text-slate-500">Verification Officer Panel</p>
      </aside>

      {/* Top bar */}
      <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-slate-200 bg-white/90 px-4 backdrop-blur sm:px-6 lg:pl-72">
        <div className="flex items-center gap-2 lg:hidden">
          <button onClick={() => setOpen(true)} className="rounded-lg p-2 text-slate-600 hover:bg-slate-100" aria-label="Open menu">
            <Menu className="h-5 w-5" />
          </button>
          <Logo to="/admin/dashboard" suffix="Admin" />
        </div>
        <div className="hidden lg:block" />
        <div className="flex items-center gap-2">
          <NotificationBell allPath="/admin/notifications" />
          <UserMenu profilePath="/admin/profile" />
        </div>
      </header>

      {/* Mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/50" onClick={() => setOpen(false)} aria-hidden />
          <aside className="absolute inset-y-0 left-0 flex w-72 flex-col bg-slate-900 px-4 py-5">
            <div className="mb-8 flex items-center justify-between px-2">
              <Logo to="/admin/dashboard" light suffix="Admin" />
              <button onClick={() => setOpen(false)} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800" aria-label="Close menu">
                <X className="h-5 w-5" />
              </button>
            </div>
            <NavLinks onNavigate={() => setOpen(false)} />
          </aside>
        </div>
      )}
    </>
  )
}
