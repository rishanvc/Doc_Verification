import { AlertTriangle, Check, CheckCircle2, CircleDashed, Copy, HelpCircle, RefreshCw, XCircle } from 'lucide-react'
import { useMemo, useState } from 'react'
import toast from 'react-hot-toast'
import { formatDateTime } from '../../utils/format'
import Button from '../ui/Button'
import OCRConfidenceBadge, { OCRStatusBadge } from './OCRConfidenceBadge'

const CHECK_STYLE = {
  match: { icon: CheckCircle2, label: 'Found in text', cls: 'text-emerald-700' },
  partial: { icon: AlertTriangle, label: 'Partly found', cls: 'text-amber-700' },
  not_found: { icon: XCircle, label: 'Not found', cls: 'text-red-700' },
  not_provided: { icon: CircleDashed, label: 'Not provided', cls: 'text-slate-400' },
  no_text: { icon: HelpCircle, label: 'No OCR text', cls: 'text-slate-400' },
}

/** Wrap the words the officer is looking for in <mark> so they stand out. */
function highlight(text, terms) {
  const words = [...new Set(terms.flatMap((t) => String(t || '').split(/\s+/)).filter((w) => w.length > 2))]
  if (!words.length) return text
  const escaped = words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  const re = new RegExp(`(${escaped.join('|')})`, 'gi')
  return text.split(re).map((part, i) =>
    i % 2 === 1 ? <mark key={i} className="rounded bg-yellow-300/80 px-0.5 text-slate-900">{part}</mark> : part,
  )
}

export function OCRChecks({ checks }) {
  return (
    <ul className="divide-y divide-slate-100">
      {checks.map((c) => {
        const s = CHECK_STYLE[c.result] || CHECK_STYLE.no_text
        const Icon = s.icon
        return (
          <li key={c.field} className="flex items-center justify-between gap-3 py-2.5 text-sm">
            <div className="min-w-0">
              <p className="text-xs text-slate-500">{c.label}</p>
              <p className="truncate font-medium text-slate-900">{c.expected || '—'}</p>
            </div>
            <span className={`inline-flex shrink-0 items-center gap-1 text-xs font-medium ${s.cls}`}>
              <Icon className="h-4 w-4" aria-hidden /> {s.label}
            </span>
          </li>
        )
      })}
    </ul>
  )
}

export default function OCRTextViewer({ doc, onRerun, rerunning }) {
  const [copied, setCopied] = useState(false)
  const terms = useMemo(
    () => (doc.ocr_checks || []).filter((c) => c.result === 'match' || c.result === 'partial').map((c) => c.expected),
    [doc.ocr_checks],
  )

  const copy = async () => {
    await navigator.clipboard.writeText(doc.extracted_text)
    setCopied(true)
    toast.success('Text copied')
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <section className="card">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
        <div>
          <h2 className="font-semibold text-slate-900">OCR extracted text</h2>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <OCRStatusBadge status={doc.ocr_status} />
            <OCRConfidenceBadge confidence={doc.ocr_confidence} ocrStatus={doc.ocr_status} />
            {doc.ocr_processed_at && <span className="text-xs text-slate-400">{formatDateTime(doc.ocr_processed_at)}</span>}
          </div>
        </div>
        <div className="flex gap-2">
          {doc.extracted_text && (
            <Button variant="secondary" size="sm" icon={copied ? Check : Copy} onClick={copy}>{copied ? 'Copied' : 'Copy'}</Button>
          )}
          <Button variant="secondary" size="sm" icon={RefreshCw} onClick={onRerun} loading={rerunning}>Re-run OCR</Button>
        </div>
      </div>
      <div className="p-5">
        {doc.ocr_status === 'failed' ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            <p className="font-semibold">OCR could not read this document</p>
            <p className="mt-1">{doc.ocr_error}</p>
            <p className="mt-2 text-red-700">Check the image yourself. If it's unreadable, reject it with "OCR text unreadable" or "Blurry image".</p>
          </div>
        ) : doc.extracted_text ? (
          <pre className="max-h-80 overflow-auto whitespace-pre-wrap rounded-xl bg-slate-50 p-4 font-mono text-[13px] leading-relaxed text-slate-800 ring-1 ring-inset ring-slate-200">
            {highlight(doc.extracted_text, terms)}
          </pre>
        ) : (
          <p className="text-sm text-slate-500">OCR has not run yet.</p>
        )}
        {terms.length > 0 && <p className="mt-2 text-xs text-slate-500">Highlighted words match the details the user entered.</p>}
      </div>
    </section>
  )
}
