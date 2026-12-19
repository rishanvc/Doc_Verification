import { initials } from '../../utils/format'

const SIZES = { sm: 'h-8 w-8 text-xs', md: 'h-10 w-10 text-sm', lg: 'h-20 w-20 text-2xl', xl: 'h-28 w-28 text-3xl' }

export default function Avatar({ user, size = 'md', className = '' }) {
  if (user?.profile_picture) {
    return (
      <img
        src={user.profile_picture}
        alt={user.full_name}
        className={`${SIZES[size]} shrink-0 rounded-full object-cover ring-2 ring-white ${className}`}
      />
    )
  }
  return (
    <div
      className={`${SIZES[size]} flex shrink-0 items-center justify-center rounded-full bg-indigo-100 font-semibold text-indigo-700 ring-2 ring-white ${className}`}
      aria-label={user?.full_name}
    >
      {initials(user?.full_name) || '?'}
    </div>
  )
}
