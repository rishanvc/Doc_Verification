import { ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import toast from 'react-hot-toast'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import AuthLayout from '../../components/layout/AuthLayout'
import Button from '../../components/ui/Button'
import FormField, { PasswordField } from '../../components/ui/FormField'
import { useAuth } from '../../context/AuthContext'
import { getErrorMessage } from '../../utils/errors'

export default function AdminLogin() {
  const { adminLogin } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [form, setForm] = useState({ email: location.state?.email || '', password: '' })
  const [loading, setLoading] = useState(false)

  const onSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      await adminLogin(form.email.trim(), form.password)
      toast.success('Signed in as admin')
      const from = location.state?.from?.pathname
      navigate(from?.startsWith('/admin') ? from : '/admin/dashboard', { replace: true })
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout variant="admin" title="Admin sign in" subtitle="For verification officers only.">
      <form onSubmit={onSubmit} className="space-y-5">
        <FormField label="Admin email" type="email" autoComplete="username" value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })} required />
        <PasswordField autoComplete="current-password" value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })} required />
        <Button type="submit" loading={loading} icon={ShieldCheck} variant="dark" className="w-full" size="lg">
          Sign in to admin panel
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-600">
        Not an admin? <Link to="/login" className="font-medium text-indigo-600 hover:text-indigo-700">User login</Link>
      </p>
    </AuthLayout>
  )
}
