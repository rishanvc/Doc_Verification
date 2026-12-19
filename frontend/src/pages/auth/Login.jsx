import { LogIn } from 'lucide-react'
import { useState } from 'react'
import toast from 'react-hot-toast'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import AuthLayout from '../../components/layout/AuthLayout'
import Button from '../../components/ui/Button'
import FormField, { PasswordField } from '../../components/ui/FormField'
import { useAuth } from '../../context/AuthContext'
import { getErrorMessage, getFieldErrors } from '../../utils/errors'

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [form, setForm] = useState({ email: '', password: '' })
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const onSubmit = async (e) => {
    e.preventDefault()
    setErrors({})
    setLoading(true)
    try {
      const user = await login(form.email.trim(), form.password)
      toast.success(`Welcome back, ${user.full_name.split(' ')[0]}!`)
      navigate(location.state?.from?.pathname || '/dashboard', { replace: true })
    } catch (err) {
      const data = err.response?.data
      if (data?.code === 'email_not_verified') {
        toast('Please verify your email first. We sent you a new code.', { icon: '✉️' })
        navigate('/verify-email', { state: { email: data.email, sendCode: true } })
      } else if (data?.code === 'use_admin_login') {
        toast.error('This is an admin account. Use the admin login page.')
        navigate('/admin/login', { state: { email: form.email } })
      } else {
        setErrors(getFieldErrors(err))
        toast.error(getErrorMessage(err))
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout title="Welcome back" subtitle="Log in to upload and track your documents.">
      <form onSubmit={onSubmit} className="space-y-5" noValidate>
        <FormField
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={form.email}
          onChange={onChange}
          error={errors.email}
          required
        />
        <div>
          <PasswordField
            name="password"
            autoComplete="current-password"
            placeholder="Your password"
            value={form.password}
            onChange={onChange}
            error={errors.password}
            required
          />
          <div className="mt-2 text-right">
            <Link to="/forgot-password" className="text-sm font-medium text-indigo-600 hover:text-indigo-700">
              Forgot password?
            </Link>
          </div>
        </div>
        <Button type="submit" loading={loading} icon={LogIn} className="w-full" size="lg">
          Log in
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-600">
        New here?{' '}
        <Link to="/register" className="font-semibold text-indigo-600 hover:text-indigo-700">Create an account</Link>
      </p>
      <p className="mt-2 text-center text-xs text-slate-500">
        Verification officer? <Link to="/admin/login" className="font-medium text-slate-700 hover:underline">Admin login</Link>
      </p>
    </AuthLayout>
  )
}
