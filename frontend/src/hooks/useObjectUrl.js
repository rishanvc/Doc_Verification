import { useEffect, useMemo } from 'react'

/** A temporary URL for a local File (for previews before upload). Freed automatically. */
export function useObjectUrl(file) {
  const url = useMemo(() => (file ? URL.createObjectURL(file) : null), [file])
  useEffect(() => () => url && URL.revokeObjectURL(url), [url])
  return url
}
