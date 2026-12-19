// Turn a Django REST Framework error response into something we can show.

function firstMessage(value) {
  if (!value) return null
  if (typeof value === 'string') return value
  if (Array.isArray(value)) return firstMessage(value[0])
  if (typeof value === 'object') return firstMessage(Object.values(value)[0])
  return String(value)
}

/** One human-readable message for a toast. */
export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (!error?.response) {
    if (error?.code === 'ERR_NETWORK') return 'Cannot reach the server. Is the backend running?'
    return error?.message || fallback
  }
  const { status, data } = error.response
  if (status === 429) return data?.detail || 'Too many attempts. Please wait a minute and try again.'
  if (status >= 500) return 'Server error. Please try again in a moment.'
  if (data instanceof Blob) return fallback
  return data?.detail || data?.non_field_errors?.[0] || firstMessage(data) || fallback
}

/** { field: "message" } for showing errors under form inputs. */
export function getFieldErrors(error) {
  const data = error?.response?.data
  if (!data || typeof data !== 'object' || Array.isArray(data)) return {}
  const out = {}
  for (const [key, value] of Object.entries(data)) {
    if (key === 'detail' || key === 'code') continue
    out[key] = firstMessage(value)
  }
  return out
}
