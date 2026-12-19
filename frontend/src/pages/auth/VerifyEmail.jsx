import { MailCheck } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import toast from 'react-hot-toast'
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import AuthLayout from '../../components/layout/AuthLayout'
import Button from '../../components/ui/Button'
import OTPInput from '../../components/ui/OTPInput'
import { useAuth } from '../../context/AuthContext'
import { authService } from '../../services/authService'
import { getErrorMessage } from '../../utils/errors'

const COOLDOWN = 60

export default function VerifyEmail() {
  const location = useLocation()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { completeAuth } = useAuth()
  const email = location.state?.email || params.get('email') || ''

  const [otp, setOtp] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [cooldown, setCooldown] = useState(location.state?.sendCode ? 0 : COOLDOWN)
  const sentOnce = useRef(false)

  // Countdown for the "Resend code" button
  useEffect(() => {
    if (cooldown <= 0) return undefined
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000)
    return () => clearTimeout(t)
  }, [cooldown])

  const resend = async () => {
    try {
      await authService.resendOtp(email)
      toast.success('A new code is on its way.')
      setCooldown(COOLDOWN)
    } catch (err) {
      toast.error(getErrorMessage(err))
    }
  }

  // Coming from login with an unverified account: send a fresh code automatically
  useEffect(() => {
    if (location.state?.sendCode && email && !sentOnce.current) {
      sentOnce.current = true
      authService.resendOtp(email).then(() => setCooldown(COOLDOWN)).catch(() => {})
    }
  }, [location.state, email])

  if (!email) return <Navigate to="/register" replace />

  const onSubmit = async (e) => {
    e.preventDefault()
    if (otp.length !== 6) {
      setError('Enter all 6 digits.')
      return
    }
    setError('')
    setLoading(true)
    try {
      const data = await authService.verifyEmail(email, otp)
      completeAuth(data)
      toast.success('Email verified. Welcome to DocVerify!')
      navigate('/dashboard', { replace: true })
    } catch (err) {
      setError(getErrorMessage(err))
      setOtp('')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout title="Verify your email" subtitle={<>We sent a 6-digit code to <strong className="text-slate-700">{email}</strong>.</>}>
      <form onSubmit={onSubmit} className="space-y-6">
        <div>
          <OTPInput value={otp} onChange={setOtp} disabled={loading} error={Boolean(error)} />
          {error && <p className="mt-2 text-sm text-red-600" role="alert">{error}</p>}
          <p className="mt-3 text-xs text-slate-500">
            Running locally? With EMAIL_MODE=console the code is printed in the Django terminal.
          </p>
        </div>
        <Button type="submit" loading={loading} icon={MailCheck} className="w-full" size="lg">
          Verify email
        </Button>
      </form>
      <div className="mt-6 text-center text-sm text-slate-600">
        Didn't get it?{' '}
        {cooldown > 0 ? (
          <span className="text-slate-400 tabular">Resend in {cooldown}s</span>
        ) : (
          <button onClick={resend} className="font-semibold text-indigo-600 hover:text-indigo-700">Resend code</button>
        )}
      </div>
      <p className="mt-2 text-center text-sm">
        <Link to="/login" className="text-slate-500 hover:text-slate-700">Back to login</Link>
      </p>
    </AuthLayout>
  )
}
