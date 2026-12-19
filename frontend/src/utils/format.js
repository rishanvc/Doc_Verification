const dateFmt = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
const dateTimeFmt = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit',
})
const timeFmt = new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit' })

export const formatDate = (value) => (value ? dateFmt.format(new Date(value)) : '—')
export const formatDateTime = (value) => (value ? dateTimeFmt.format(new Date(value)) : '—')
export const formatTime = (value) => (value ? timeFmt.format(new Date(value)) : '')

/** "2024-04-12" -> "12/04/2024" without timezone shifts */
export function formatDob(value) {
  if (!value) return '—'
  const [y, m, d] = value.split('-')
  return `${d}/${m}/${y}`
}

export function timeAgo(value) {
  if (!value) return ''
  const seconds = Math.round((Date.now() - new Date(value).getTime()) / 1000)
  if (seconds < 60) return 'just now'
  const minutes = Math.round(seconds / 60)
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours} hr ago`
  const days = Math.round(hours / 24)
  if (days < 7) return `${days} day${days > 1 ? 's' : ''} ago`
  return formatDate(value)
}

export function formatFileSize(bytes) {
  if (!bytes) return '0 KB'
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function initials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('')
}

/** "Showing 1–10 of 95 documents" */
export function showingText(page, pageSize, count, noun = 'items') {
  if (!count) return `No ${noun}`
  const start = (page - 1) * pageSize + 1
  const end = Math.min(page * pageSize, count)
  return `Showing ${start}–${end} of ${count} ${noun}`
}
