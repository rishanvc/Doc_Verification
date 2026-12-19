import { useEffect, useState } from 'react'
import { documentService } from '../services/documentService'

/**
 * Document files are protected (they need the JWT), so <img src="/api/..."> can't load them.
 * We download the file as a Blob with axios and give the browser a temporary object URL.
 * `version` lets callers force a reload (e.g. after a reupload).
 */
export function useDocumentFile(id, { enabled = true, version = 0 } = {}) {
  const key = `${id}:${version}`
  // The result remembers which request it belongs to, so "loading" can be derived.
  const [result, setResult] = useState({ key: null, url: null, type: null, error: null })

  useEffect(() => {
    if (!id || !enabled) return undefined
    let objectUrl = null
    let cancelled = false

    documentService
      .fileBlob(id)
      .then((blob) => {
        if (cancelled) return
        objectUrl = URL.createObjectURL(blob)
        setResult({ key, url: objectUrl, type: blob.type, error: null })
      })
      .catch(() => !cancelled && setResult({ key, url: null, type: null, error: 'Could not load file' }))

    return () => {
      cancelled = true
      if (objectUrl) URL.revokeObjectURL(objectUrl) // free memory
    }
  }, [id, enabled, key])

  const current = result.key === key
  return {
    url: current ? result.url : null,
    type: current ? result.type : null,
    error: current ? result.error : null,
    loading: Boolean(id && enabled && !current),
  }
}
