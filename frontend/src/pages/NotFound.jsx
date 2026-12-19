import { Link } from 'react-router-dom'
import Button from '../components/ui/Button'
import { homeFor, useAuth } from '../context/AuthContext'

export default function NotFound() {
  const { user } = useAuth()
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 text-center">
      <p className="text-6xl font-extrabold text-indigo-600">404</p>
      <h1 className="mt-4 text-2xl font-bold text-slate-900">Page not found</h1>
      <p className="mt-2 text-slate-500">The page you're looking for doesn't exist or was moved.</p>
      <Link to={user ? homeFor(user) : '/'} className="mt-6"><Button>{user ? 'Back to dashboard' : 'Back to home'}</Button></Link>
    </div>
  )
}
