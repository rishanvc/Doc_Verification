import { CheckCircle2, XCircle } from 'lucide-react'
import { useState } from 'react'
import { formatDateTime } from '../../utils/format'
import Button from '../ui/Button'
import { ConfirmModal } from '../ui/Modal'
import RejectModal from './RejectModal'

/** Approve / Reject for a pending document; the decision summary once it's reviewed. */
export default function ReviewActions({ doc, onReview, submitting }) {
  const [notes, setNotes] = useState('')
  const [confirmApprove, setConfirmApprove] = useState(false)
  const [rejectOpen, setRejectOpen] = useState(false)

  if (doc.status !== 'pending') {
    const approved = doc.status === 'approved'
    return (
      <section className={`rounded-2xl border p-5 ${approved ? 'border-emerald-200 bg-emerald-50' : 'border-red-200 bg-red-50'}`}>
        <p className={`flex items-center gap-2 font-semibold ${approved ? 'text-emerald-900' : 'text-red-900'}`}>
          {approved ? <CheckCircle2 className="h-5 w-5" /> : <XCircle className="h-5 w-5" />}
          {approved ? 'Approved' : 'Rejected'}
        </p>
        <p className={`mt-1 text-sm ${approved ? 'text-emerald-800' : 'text-red-800'}`}>
          by {doc.reviewed_by_name || 'an admin'} on {formatDateTime(doc.reviewed_at)}
        </p>
        {!approved && doc.reject_reason && (
          <p className="mt-3 text-sm text-red-900"><span className="font-medium">Reason:</span> {doc.reject_reason}</p>
        )}
        {!approved && <p className="mt-2 text-xs text-red-700">Waiting for the user to reupload.</p>}
      </section>
    )
  }

  return (
    <section className="card p-5">
      <h2 className="font-semibold text-slate-900">Decision</h2>
      <p className="mt-0.5 text-sm text-slate-500">Compare the document with the user's details, then decide.</p>
      <label htmlFor="approve-notes" className="label mt-4">Verification notes (internal, optional)</label>
      <textarea
        id="approve-notes"
        className="input min-h-20"
        placeholder="e.g. OCR matched successfully"
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        maxLength={2000}
      />
      <div className="mt-4 grid grid-cols-2 gap-3">
        <Button variant="success" icon={CheckCircle2} onClick={() => setConfirmApprove(true)} disabled={submitting} size="lg">Approve</Button>
        <Button variant="danger" icon={XCircle} onClick={() => setRejectOpen(true)} disabled={submitting} size="lg">Reject</Button>
      </div>

      <ConfirmModal
        open={confirmApprove}
        onClose={() => setConfirmApprove(false)}
        onConfirm={async () => { await onReview({ status: 'approved', verification_notes: notes }); setConfirmApprove(false) }}
        loading={submitting}
        variant="primary"
        title="Approve this document?"
        confirmText="Approve"
        message={`${doc.user.full_name}'s ${doc.document_type_display} will be marked as verified and they'll be notified.`}
      />
      <RejectModal
        open={rejectOpen}
        onClose={() => setRejectOpen(false)}
        loading={submitting}
        onSubmit={async (reason) => {
          const ok = await onReview({ status: 'rejected', reject_reason: reason, verification_notes: notes })
          if (ok) setRejectOpen(false)
        }}
      />
    </section>
  )
}
