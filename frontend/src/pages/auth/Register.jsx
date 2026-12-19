import { Check, UserPlus } from 'lucide-react'
import { useState } from 'react'
import toast from 'react-hot-toast'
import { Link, useNavigate } from 'react-router-dom'
import AuthLayout from '../../components/layout/AuthLayout'
import Button from '../../components/ui/Button'
import FormField, { PasswordField } from '../../components/ui/FormField'
import { authService } from '../../services/authService'
import { getErrorMessage, getFieldErrors } from '../../utils/errors'

const RULES = [
  { test: (p) => p.length >= 8, text: 'At least 8 characters' },
  { test: (p) => /[A-Za-z]/.test(p), text: 'Contains a letter' },
  { test: (p) => /\d/.test(p), text: 'Contains a number' },
]

export default function Register() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ full_name: '', email: '', password: '', confirm_password: '' })
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const validate = () => {
    const errs = {}
    if (form.full_name.trim().length < 3) errs.full_name = 'Please enter your full name.'
    if (!/^\S+@\S+\.\S+$/.test(form.email)) errs.email = 'Enter a valid email address.'
    if (!RULES.every((r) => r.test(form.password))) errs.password = 'Password does not meet the requirements.'
    if (form.password !== form.confirm_password) errs.confirm_password = 'Passwords do not match.'
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  const onSubmit = async (e) => {
    e.preventDefault()
    if (!validate()) return
    setLoading(true)
    try {
      const res = await authService.register({ ...form, email: form.email.trim() })
      toast.success(res.message)
      navigate('/verify-email', { state: { email: res.email } })
    } catch (err) {
      setErrors(getFieldErrors(err))
      toast.error(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout title="Create your account" subtitle="It takes less than a minute. We'll email you a code to verify it.">
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <FormField label="Full name" name="full_name" autoComplete="name" placeholder="Rahul Kumar"
          value={form.full_name} onChange={onChange} error={errors.full_name} required />
        <FormField label="Email" name="email" type="email" autoComplete="email" placeholder="you@example.com"
          value={form.email} onChange={onChange} error={errors.email} required />
        <div>
          <PasswordField name="password" autoComplete="new-password" placeholder="Create a password"
            value={form.password} onChange={onChange} error={errors.password} required />
          <ul className="mt-2 grid grid-cols-1 gap-1 sm:grid-cols-3">
            {RULES.map((r) => {
              const ok = r.test(form.password)
              return (
                <li key={r.text} className={`flex items-center gap-1 text-xs ${ok ? 'text-emerald-700' : 'text-slate-500'}`}>
                  <Check className={`h-3.5 w-3.5 ${ok ? 'opacity-100' : 'opacity-30'}`} aria-hidden />
                  {r.text}
                </li>
              )
            })}
          </ul>
        </div>
        <PasswordField label="Confirm password" name="confirm_password" autoComplete="new-password"
          placeholder="Repeat your password" value={form.confirm_password} onChange={onChange}
          error={errors.confirm_password} required />
        <Button type="submit" loading={loading} icon={UserPlus} className="w-full" size="lg">
          Create account
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-600">
        Already have an account?{' '}
        <Link to="/login" className="font-semibold text-indigo-600 hover:text-indigo-700">Log in</Link>
      </p>
    </AuthLayout>
  )
}
