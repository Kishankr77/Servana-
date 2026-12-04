import { useId, useState } from 'react'
import { AlertCircle, Eye, EyeOff } from 'lucide-react'

export default function InputField({
  label,
  name,
  id,
  type = 'text',
  icon: Icon,
  error,
  hint,
  required = false,
  passwordToggle = false,
  multiline = false,
  rows = 4,
  className = '',
  'aria-describedby': describedBy,
  ...props
}) {
  const generatedId = useId()
  const fieldId = id || name || generatedId
  const descriptionId = `${generatedId}-description`
  const descriptionIds = [describedBy, (error || hint) && descriptionId].filter(Boolean).join(' ')
  const [visible, setVisible] = useState(false)
  const isPassword = type === 'password'
  const inputType = isPassword && visible ? 'text' : type

  const controlClass = [
    'field-control',
    Icon ? 'pl-10' : '',
    isPassword && passwordToggle ? 'pr-11' : '',
    error ? 'field-control-error' : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div className={className}>
      {label && (
        <label htmlFor={fieldId} className="field-label">
          {label}
          {required && <span aria-hidden="true" className="ml-0.5 text-rose-500">*</span>}
        </label>
      )}

      <div className="relative">
        {Icon && (
          <Icon
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
          />
        )}

        {multiline ? (
          <textarea
            id={fieldId}
            name={name}
            rows={rows}
            aria-invalid={Boolean(error)}
            aria-required={required || undefined}
            aria-describedby={descriptionIds || undefined}
            className={`${controlClass} resize-none leading-6`}
            {...props}
          />
        ) : (
          <input
            id={fieldId}
            name={name}
            type={inputType}
            aria-invalid={Boolean(error)}
            aria-required={required || undefined}
            aria-describedby={descriptionIds || undefined}
            className={controlClass}
            {...props}
          />
        )}

        {isPassword && passwordToggle && (
          <button
            type="button"
            onClick={() => setVisible((value) => !value)}
            aria-label={visible ? 'Hide password' : 'Show password'}
            className="absolute right-2.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-navy-700"
          >
            {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        )}
      </div>

      {error ? (
        <p id={descriptionId} className="mt-1.5 flex items-center gap-1 text-xs font-medium text-rose-600">
          <AlertCircle aria-hidden="true" className="h-3.5 w-3.5" />
          {error}
        </p>
      ) : hint ? (
        <p id={descriptionId} className="mt-1.5 text-xs text-slate-400">{hint}</p>
      ) : null}
    </div>
  )
}
