import { Send } from 'lucide-react'
import { useState } from 'react'
import toast from 'react-hot-toast'
import { Link, useNavigate } from 'react-router-dom'
import AuthLayout from '../../components/layout/AuthLayout'
import Button from '../../components/ui/Button'
import FormField from '../../components/ui/FormField'
import { authService } from '../../services/authService'
import { getErrorMessage } from '../../utils/errors'

export default function ForgotPassword() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const onSubmit = async (e) => {
    e.preventDefault()
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setError('Enter a valid email address.')
      return
    }
    setLoading(true)
    try {
      const res = await authService.forgotPassword(email.trim())
      toast.success(res.message)
      navigate(`/reset-password?email=${encodeURIComponent(email.trim())}`)
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout title="Forgot your password?" subtitle="Enter your email and we'll send you a code to reset it.">
      <form onSubmit={onSubmit} className="space-y-5" noValidate>
        <FormField label="Email" type="email" autoComplete="email" placeholder="you@example.com"
          value={email} onChange={(e) => setEmail(e.target.value)} error={error} required />
        <Button type="submit" loading={loading} icon={Send} className="w-full" size="lg">Send reset code</Button>
      </form>
      <p className="mt-6 text-center text-sm">
        <Link to="/login" className="font-medium text-indigo-600 hover:text-indigo-700">Back to login</Link>
      </p>
    </AuthLayout>
  )
}
