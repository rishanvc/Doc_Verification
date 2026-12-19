import { FileSearch } from 'lucide-react'
import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { useSearchParams } from 'react-router-dom'
import DocumentFilters from '../../components/admin/DocumentFilters'
import DocumentTable from '../../components/admin/DocumentTable'
import OCRPreviewModal from '../../components/admin/OCRPreviewModal'
import EmptyState from '../../components/ui/EmptyState'
import { Skeleton } from '../../components/ui/Loader'
import PageHeader from '../../components/ui/PageHeader'
import Pagination from '../../components/ui/Pagination'
import { useDebounce } from '../../hooks/useDebounce'
import { adminService } from '../../services/adminService'
import { PAGE_SIZE } from '../../utils/constants'
import { getErrorMessage } from '../../utils/errors'
import { cleanParams } from '../../utils/params'

const FILTER_KEYS = ['status', 'ocr_status', 'low_confidence', 'document_type', 'reuploaded', 'ordering', 'search', 'page']

/** The OCR dropdown is one control, but maps to two API filters. */
function ocrFromParams(p) {
  if (p.get('low_confidence') === 'true') return 'low'
  return p.get('ocr_status') || ''
}

export default function AdminDocuments() {
  const [params, setParams] = useSearchParams()
  const [search, setSearch] = useState(params.get('search') || '')
  const debouncedSearch = useDebounce(search)
  const [data, setData] = useState(null)
  const [previewDoc, setPreviewDoc] = useState(null)

  const page = Number(params.get('page') || 1)
  const filters = {
    status: params.get('status') || '',
    ocr: ocrFromParams(params),
    document_type: params.get('document_type') || '',
    reuploaded: params.get('reuploaded') || '',
    ordering: params.get('ordering') || '',
  }

  const setFilters = (changes) => {
    const current = Object.fromEntries(FILTER_KEYS.map((k) => [k, params.get(k) || '']))
    const next = { ...current, ...changes, page: changes.page ?? 1 }
    if ('ocr' in changes) {
      next.ocr_status = changes.ocr === 'low' ? '' : changes.ocr
      next.low_confidence = changes.ocr === 'low' ? 'true' : ''
      delete next.ocr
    }
    setParams(cleanParams(next))
  }

  // Search box -> URL (debounced so we don't query on every keystroke)
  useEffect(() => {
    if ((params.get('search') || '') !== debouncedSearch) {
      const current = Object.fromEntries(FILTER_KEYS.map((k) => [k, params.get(k) || '']))
      setParams(cleanParams({ ...current, search: debouncedSearch, page: 1 }))
    }
  }, [debouncedSearch, params, setParams])

  // URL -> API
  const query = params.toString()
  useEffect(() => {
    let cancelled = false
    const apiParams = Object.fromEntries(new URLSearchParams(query))
    adminService
      .documents({ page_size: PAGE_SIZE, ...apiParams })
      .then((d) => !cancelled && setData({ ...d, query }))
      .catch((err) => !cancelled && toast.error(getErrorMessage(err)))
    return () => { cancelled = true }
  }, [query])

  const loading = !data || data.query !== query

  return (
    <div>
      <PageHeader title="All documents" subtitle="Search, filter and review every uploaded document." />
      <div className="card overflow-hidden">
        <DocumentFilters filters={filters} onChange={setFilters} search={search} onSearch={setSearch} />
        {loading ? (
          <div className="space-y-3 p-4">{[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-14" />)}</div>
        ) : data.results.length === 0 ? (
          <EmptyState icon={FileSearch} title="No documents found" message="Try changing the filters or search term." />
        ) : (
          <>
            <DocumentTable documents={data.results} onPreview={setPreviewDoc} />
            <Pagination page={page} totalPages={data.total_pages} count={data.count} pageSize={PAGE_SIZE}
              onPageChange={(p) => setFilters({ page: p })} noun="documents" />
          </>
        )}
      </div>
      <OCRPreviewModal doc={previewDoc} onClose={() => setPreviewDoc(null)} />
    </div>
  )
}
