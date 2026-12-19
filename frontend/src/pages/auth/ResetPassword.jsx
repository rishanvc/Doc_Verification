import { KeyRound } from 'lucide-react'
import { useState } from 'react'
import toast from 'react-hot-toast'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import AuthLayout from '../../components/layout/AuthLayout'
import Button from '../../components/ui/Button'
import FormField, { PasswordField } from '../../components/ui/FormField'
import OTPInput from '../../components/ui/OTPInput'
import { authService } from '../../services/authService'
import { getErrorMessage, getFieldErrors } from '../../utils/errors'

export default function ResetPassword() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const [form, setForm] = useState({ email: params.get('email') || '', otp: '', new_password: '', confirm_password: '' })
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)

  const set = (name, value) => setForm((f) => ({ ...f, [name]: value }))

  const onSubmit = async (e) => {
    e.preventDefault()
    const errs = {}
    if (form.otp.length !== 6) errs.otp = 'Enter the 6-digit code from the email.'
    if (form.new_password.length < 8) errs.new_password = 'Password must be at least 8 characters.'
    if (form.new_password !== form.confirm_password) errs.confirm_password = 'Passwords do not match.'
    setErrors(errs)
    if (Object.keys(errs).length) return

    setLoading(true)
    try {
      const res = await authService.resetPassword({ ...form, email: form.email.trim() })
      toast.success(res.message)
      navigate('/login', { replace: true })
    } catch (err) {
      const fieldErrors = getFieldErrors(err)
      setErrors({ ...fieldErrors, otp: err.response?.data?.detail })
      toast.error(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout title="Reset your password" subtitle="Enter the code we emailed you and choose a new password.">
      <form onSubmit={onSubmit} className="space-y-5" noValidate>
        <FormField label="Email" type="email" value={form.email} onChange={(e) => set('email', e.target.value)}
          error={errors.email} required />
        <div>
          <span className="label">Reset code</span>
          <OTPInput value={form.otp} onChange={(v) => set('otp', v)} error={Boolean(errors.otp)} />
          {errors.otp && <p className="mt-1.5 text-sm text-red-600">{errors.otp}</p>}
        </div>
        <PasswordField label="New password" autoComplete="new-password" value={form.new_password}
          onChange={(e) => set('new_password', e.target.value)} error={errors.new_password} required />
        <PasswordField label="Confirm new password" autoComplete="new-password" value={form.confirm_password}
          onChange={(e) => set('confirm_password', e.target.value)} error={errors.confirm_password} required />
        <Button type="submit" loading={loading} icon={KeyRound} className="w-full" size="lg">Reset password</Button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-600">
        No code? <Link to="/forgot-password" className="font-medium text-indigo-600 hover:text-indigo-700">Send again</Link>
      </p>
    </AuthLayout>
  )
}
