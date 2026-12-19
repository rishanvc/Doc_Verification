import { XCircle } from 'lucide-react'
import { useState } from 'react'
import { REJECT_REASONS } from '../../utils/constants'
import Button from '../ui/Button'
import Modal from '../ui/Modal'

/** Pick one or more standard reasons and/or write details. The user sees this text. */
export default function RejectModal({ open, onClose, onSubmit, loading }) {
  const [selected, setSelected] = useState([])
  const [details, setDetails] = useState('')
  const [error, setError] = useState('')

  const toggle = (reason) =>
    setSelected((s) => (s.includes(reason) ? s.filter((r) => r !== reason) : [...s, reason]))

  const submit = () => {
    const reason = [selected.join(', '), details.trim()].filter(Boolean).join('. ')
    if (!reason) {
      setError('Choose a reason or describe the problem.')
      return
    }
    setError('')
    onSubmit(reason)
  }

  const close = () => {
    setSelected([])
    setDetails('')
    setError('')
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={close}
      title="Reject document"
      footer={
        <>
          <Button variant="secondary" onClick={close} disabled={loading}>Cancel</Button>
          <Button variant="danger" icon={XCircle} onClick={submit} loading={loading}>Reject document</Button>
        </>
      }
    >
      <p className="text-sm text-slate-600">The user will see this reason and can upload a corrected document.</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {REJECT_REASONS.map((r) => {
          const on = selected.includes(r)
          return (
            <button
              key={r}
              type="button"
              onClick={() => toggle(r)}
              aria-pressed={on}
              className={`rounded-full border px-3 py-1.5 text-sm transition ${
                on ? 'border-red-500 bg-red-50 font-medium text-red-700' : 'border-slate-300 text-slate-700 hover:border-slate-400'
              }`}
            >
              {r}
            </button>
          )
        })}
      </div>
      <label className="label mt-5" htmlFor="reject-details">Additional details (optional)</label>
      <textarea
        id="reject-details"
        className="input min-h-24"
        placeholder="e.g. The bottom of the card is cut off — please include the full card."
        value={details}
        onChange={(e) => setDetails(e.target.value)}
        maxLength={800}
      />
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
    </Modal>
  )
}
