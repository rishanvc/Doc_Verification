import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { homeFor, useAuth } from '../context/AuthContext'
import { PageLoader } from './ui/Loader'

/**
 * Wrap routes that need a login.
 *   <ProtectedRoute role="user" />   -> only regular users
 *   <ProtectedRoute role="admin" />  -> only admins
 */
export default function ProtectedRoute({ role }) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) return <PageLoader text="Checking your session…" />

  if (!user) {
    const loginPath = role === 'admin' ? '/admin/login' : '/login'
    return <Navigate to={loginPath} replace state={{ from: location }} />
  }

  if (role && user.role !== role) {
    return <Navigate to={homeFor(user)} replace />
  }

  return <Outlet />
}

/** For login/register pages: if you're already logged in, go to your dashboard. */
export function PublicOnlyRoute() {
  const { user, loading } = useAuth()
  if (loading) return <PageLoader />
  if (user) return <Navigate to={homeFor(user)} replace />
  return <Outlet />
}
