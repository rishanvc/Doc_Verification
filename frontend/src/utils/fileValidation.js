import { ALLOWED_EXTENSIONS, MAX_UPLOAD_MB } from './constants'
import { formatFileSize } from './format'

/** Check a file in the browser before uploading (the server checks again). Returns an error or null. */
export function validateFile(file) {
  const ext = file.name.split('.').pop().toLowerCase()
  if (!ALLOWED_EXTENSIONS.includes(ext)) return `Unsupported file type. Use ${ALLOWED_EXTENSIONS.join(', ').toUpperCase()}.`
  if (file.size > MAX_UPLOAD_MB * 1024 * 1024) return `File is too large (${formatFileSize(file.size)}). Maximum is ${MAX_UPLOAD_MB} MB.`
  if (file.size === 0) return 'This file is empty.'
  return null
}
