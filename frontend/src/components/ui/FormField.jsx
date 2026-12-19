import { Eye, EyeOff } from 'lucide-react'
import { useId, useState } from 'react'

/** Label + input + error/help text. Pass `as="select"` or `as="textarea"` for other controls. */
export default function FormField({ label, error, help, as = 'input', className = '', children, ...props }) {
  const id = useId()
  const Control = as
  const describedBy = error ? `${id}-error` : help ? `${id}-help` : undefined
  return (
    <div className={className}>
      {label && (
        <label htmlFor={id} className="label">
          {label}
          {props.required && <span className="text-red-500" aria-hidden> *</span>}
        </label>
      )}
      <Control
        id={id}
        className={`input ${error ? 'input-error' : ''} ${as === 'textarea' ? 'min-h-24 resize-y' : ''}`}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
        {...props}
      >
        {children}
      </Control>
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-sm text-red-600">{error}</p>
      ) : (
        help && <p id={`${id}-help`} className="mt-1.5 text-xs text-slate-500">{help}</p>
      )}
    </div>
  )
}

export function PasswordField({ label = 'Password', error, help, className = '', ...props }) {
  const id = useId()
  const [show, setShow] = useState(false)
  return (
    <div className={className}>
      <label htmlFor={id} className="label">
        {label}
        {props.required && <span className="text-red-500" aria-hidden> *</span>}
      </label>
      <div className="relative">
        <input
          id={id}
          type={show ? 'text' : 'password'}
          className={`input pr-10 ${error ? 'input-error' : ''}`}
          aria-invalid={Boolean(error)}
          {...props}
        />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 hover:text-slate-600"
          aria-label={show ? 'Hide password' : 'Show password'}
        >
          {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
      {error ? <p className="mt-1.5 text-sm text-red-600">{error}</p> : help && <p className="mt-1.5 text-xs text-slate-500">{help}</p>}
    </div>
  )
}
