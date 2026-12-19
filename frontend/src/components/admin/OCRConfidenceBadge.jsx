import { AlertTriangle, CheckCircle2, Clock, ShieldAlert, XCircle } from 'lucide-react'
import { CONFIDENCE_HIGH, CONFIDENCE_MEDIUM } from '../../utils/constants'

/**
 * 90%+ green, 70–89% yellow, below 70% red.
 * Always shows icon + number + word, so it never relies on colour alone.
 */
export default function OCRConfidenceBadge({ confidence, ocrStatus }) {
  if (ocrStatus === 'failed') {
    return (
      <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-red-50 px-2 py-0.5 text-xs font-medium text-red-800 ring-1 ring-inset ring-red-200">
        <XCircle className="h-3.5 w-3.5" aria-hidden /> No text
      </span>
    )
  }
  if (confidence === null || confidence === undefined) {
    return <span className="text-xs text-slate-400">—</span>
  }
  const value = Math.round(confidence)
  const level =
    value >= CONFIDENCE_HIGH
      ? { word: 'High', icon: CheckCircle2, cls: 'bg-emerald-50 text-emerald-800 ring-emerald-200' }
      : value >= CONFIDENCE_MEDIUM
        ? { word: 'Medium', icon: AlertTriangle, cls: 'bg-amber-50 text-amber-800 ring-amber-200' }
        : { word: 'Low', icon: ShieldAlert, cls: 'bg-red-50 text-red-800 ring-red-200' }
  const Icon = level.icon
  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset tabular ${level.cls}`}
      title={`OCR confidence: ${level.word}`}
    >
      <Icon className="h-3.5 w-3.5" aria-hidden /> {value}% <span className="sr-only">{level.word}</span>
    </span>
  )
}

export function OCRStatusBadge({ status }) {
  const map = {
    success: { label: 'Success', icon: CheckCircle2, cls: 'text-emerald-700' },
    failed: { label: 'Failed', icon: XCircle, cls: 'text-red-700' },
    pending: { label: 'Pending', icon: Clock, cls: 'text-slate-500' },
  }
  const s = map[status] || map.pending
  const Icon = s.icon
  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap text-xs font-medium ${s.cls}`}>
      <Icon className="h-3.5 w-3.5" aria-hidden /> {s.label}
    </span>
  )
}
