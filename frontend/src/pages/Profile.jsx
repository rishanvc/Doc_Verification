import { BadgeCheck, Camera, KeyRound, Save, Trash2 } from 'lucide-react'
import { useRef, useState } from 'react'
import toast from 'react-hot-toast'
import Avatar from '../components/ui/Avatar'
import Button from '../components/ui/Button'
import FormField, { PasswordField } from '../components/ui/FormField'
import PageHeader from '../components/ui/PageHeader'
import { useAuth } from '../context/AuthContext'
import { useObjectUrl } from '../hooks/useObjectUrl'
import { authService } from '../services/authService'
import { getErrorMessage, getFieldErrors } from '../utils/errors'
import { formatDate } from '../utils/format'

const MAX_AVATAR_MB = 2

function ProfileForm() {
  const { user, setUser } = useAuth()
  const [form, setForm] = useState({ full_name: user.full_name, phone: user.phone || '' })
  const [picture, setPicture] = useState(null)
  const preview = useObjectUrl(picture)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const fileRef = useRef(null)

  const choosePicture = (file) => {
    if (!file) return
    if (!file.type.startsWith('image/')) return toast.error('Please choose an image file.')
    if (file.size > MAX_AVATAR_MB * 1024 * 1024) return toast.error(`Image must be under ${MAX_AVATAR_MB} MB.`)
    setPicture(file)
  }

  const save = async (extra = {}) => {
    const data = new FormData()
    data.append('full_name', form.full_name)
    data.append('phone', form.phone)
    if (picture) data.append('profile_picture', picture)
    Object.entries(extra).forEach(([k, v]) => data.append(k, v))
    setSaving(true)
    setErrors({})
    try {
      const updated = await authService.updateProfile(data)
      setUser(updated)
      setPicture(null)
      toast.success('Profile updated')
    } catch (err) {
      setErrors(getFieldErrors(err))
      toast.error(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  const shownUser = preview ? { ...user, profile_picture: preview } : user

  return (
    <section className="card p-5 sm:p-6">
      <h2 className="font-semibold text-slate-900">Personal information</h2>
      <div className="mt-5 flex flex-col items-start gap-5 sm:flex-row sm:items-center">
        <div className="relative">
          <Avatar user={shownUser} size="xl" />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="absolute bottom-0 right-0 rounded-full bg-indigo-600 p-2 text-white shadow-md hover:bg-indigo-700"
            aria-label="Change profile picture"
          >
            <Camera className="h-4 w-4" />
          </button>
          <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden"
            onChange={(e) => { choosePicture(e.target.files?.[0]); e.target.value = '' }} />
        </div>
        <div className="text-sm">
          <p className="font-medium text-slate-900">Profile picture</p>
          <p className="text-slate-500">PNG or JPG, up to {MAX_AVATAR_MB} MB.</p>
          {picture && <p className="mt-1 text-amber-700">New picture selected — click Save changes.</p>}
          {user.profile_picture && !picture && (
            <button onClick={() => save({ remove_picture: 'true' })} className="mt-1 inline-flex items-center gap-1 text-red-600 hover:underline" disabled={saving}>
              <Trash2 className="h-3.5 w-3.5" /> Remove picture
            </button>
          )}
          {errors.profile_picture && <p className="mt-1 text-red-600">{errors.profile_picture}</p>}
        </div>
      </div>

      <form onSubmit={(e) => { e.preventDefault(); save() }} className="mt-6 grid gap-4 sm:grid-cols-2">
        <FormField label="Full name" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })}
          error={errors.full_name} required />
        <FormField label="Phone" type="tel" inputMode="tel" placeholder="98765 43210" value={form.phone}
          onChange={(e) => setForm({ ...form, phone: e.target.value })} error={errors.phone} />
        <div className="sm:col-span-2">
          <span className="label">Email</span>
          <div className="input flex items-center justify-between bg-slate-50 text-slate-600">
            <span className="truncate">{user.email}</span>
            {user.is_email_verified && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                <BadgeCheck className="h-4 w-4" /> Verified
              </span>
            )}
          </div>
        </div>
        <div className="flex flex-col gap-3 sm:col-span-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-slate-500">
            {user.role === 'admin' ? 'Admin' : 'Member'} since {formatDate(user.date_joined)}
          </p>
          <Button type="submit" icon={Save} loading={saving}>Save changes</Button>
        </div>
      </form>
    </section>
  )
}

function ChangePasswordForm() {
  const empty = { current_password: '', new_password: '', confirm_password: '' }
  const [form, setForm] = useState(empty)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    if (form.new_password !== form.confirm_password) {
      setErrors({ confirm_password: 'Passwords do not match.' })
      return
    }
    setSaving(true)
    setErrors({})
    try {
      await authService.changePassword(form)
      toast.success('Password changed')
      setForm(empty)
    } catch (err) {
      setErrors(getFieldErrors(err))
      toast.error(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  return (
    <section className="card p-5 sm:p-6">
      <h2 className="font-semibold text-slate-900">Change password</h2>
      <p className="mt-0.5 text-sm text-slate-500">Use at least 8 characters with letters and numbers.</p>
      <form onSubmit={submit} className="mt-5 space-y-4">
        <PasswordField label="Current password" autoComplete="current-password" value={form.current_password}
          onChange={set('current_password')} error={errors.current_password} required />
        <PasswordField label="New password" autoComplete="new-password" value={form.new_password}
          onChange={set('new_password')} error={errors.new_password} required />
        <PasswordField label="Confirm new password" autoComplete="new-password" value={form.confirm_password}
          onChange={set('confirm_password')} error={errors.confirm_password} required />
        <div className="flex justify-end">
          <Button type="submit" icon={KeyRound} loading={saving}>Update password</Button>
        </div>
      </form>
    </section>
  )
}

/** Shared by users (/profile) and admins (/admin/profile). */
export default function Profile() {
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="My profile" subtitle="Manage your personal details and password." />
      <div className="space-y-6">
        <ProfileForm />
        <ChangePasswordForm />
      </div>
    </div>
  )
}
