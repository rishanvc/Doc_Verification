import { Search, X } from 'lucide-react'

const STATUS = [
  { value: '', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
]

/** Filter bar for the admin documents list. All values live in the URL. */
export default function DocumentFilters({ filters, onChange, search, onSearch }) {
  const active = Boolean(filters.ocr || filters.document_type || filters.reuploaded || filters.status || search)

  const ocrValue = filters.ocr
  const setOcr = (v) => onChange({ ocr: v })

  return (
    <div className="space-y-3 border-b border-slate-200 p-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden />
          <input
            type="search"
            value={search}
            onChange={(e) => onSearch(e.target.value)}
            placeholder="Search by user name, email, document type or number…"
            className="input pl-9"
            aria-label="Search documents"
          />
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
          <select className="input sm:w-auto" value={filters.document_type || ''} onChange={(e) => onChange({ document_type: e.target.value })} aria-label="Document type">
            <option value="">All types</option>
            <option value="aadhaar">Aadhaar Card</option>
            <option value="pan">PAN Card</option>
            <option value="passport">Passport</option>
            <option value="degree_certificate">Degree Certificate</option>
          </select>
          <select className="input sm:w-auto" value={ocrValue || ''} onChange={(e) => setOcr(e.target.value)} aria-label="OCR filter">
            <option value="">Any OCR result</option>
            <option value="success">OCR success</option>
            <option value="failed">OCR failed</option>
            <option value="low">Low confidence</option>
          </select>
          <select className="input sm:w-auto" value={filters.ordering || '-uploaded_at'} onChange={(e) => onChange({ ordering: e.target.value })} aria-label="Sort">
            <option value="-uploaded_at">Newest first</option>
            <option value="uploaded_at">Oldest first</option>
            <option value="ocr_confidence">Lowest confidence</option>
            <option value="-ocr_confidence">Highest confidence</option>
          </select>
          <label className="flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700">
            <input type="checkbox" className="h-4 w-4 accent-indigo-600" checked={filters.reuploaded === 'true'}
              onChange={(e) => onChange({ reuploaded: e.target.checked ? 'true' : '' })} />
            Reuploaded
          </label>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1" role="tablist" aria-label="Status">
          {STATUS.map((s) => (
            <button
              key={s.value}
              role="tab"
              aria-selected={(filters.status || '') === s.value}
              onClick={() => onChange({ status: s.value })}
              className={`rounded-full px-3 py-1.5 text-sm font-medium transition ${
                (filters.status || '') === s.value ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
        {active && (
          <button onClick={() => { onSearch(''); onChange({ status: '', ocr: '', document_type: '', reuploaded: '', ordering: '' }) }}
            className="inline-flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-slate-800">
            <X className="h-4 w-4" /> Clear filters
          </button>
        )}
      </div>
    </div>
  )
}
