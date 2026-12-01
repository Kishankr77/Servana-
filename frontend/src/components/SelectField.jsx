import { useId } from 'react'
import { AlertCircle, ChevronDown } from 'lucide-react'

export default function SelectField({
  label,
  name,
  id,
  options = [],
  placeholder = 'Select an option',
  icon: Icon,
  error,
  hint,
  required = false,
  className = '',
  ...props
}) {
  const generatedId = useId()
  const fieldId = id || name || generatedId

  return (
    <div className={className}>
      {label && (
        <label htmlFor={fieldId} className="field-label">
          {label}
          {required && <span className="ml-0.5 text-rose-500">*</span>}
        </label>
      )}

      <div className="relative">
        {Icon && (
          <Icon
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-slate-400"
          />
        )}

        <select
          id={fieldId}
          name={name}
          aria-invalid={Boolean(error)}
          className={[
            'field-control appearance-none pr-10',
            Icon ? 'pl-10' : '',
            error ? 'field-control-error' : '',
          ]
            .filter(Boolean)
            .join(' ')}
          {...props}
        >
          <option value="">{placeholder}</option>
          {options.map((option) => {
            const value = typeof option === 'string' ? option : option.value
            const labelText = typeof option === 'string' ? option : option.label
            return (
              <option key={value} value={value}>
                {labelText}
              </option>
            )
          })}
        </select>

        <ChevronDown
          aria-hidden="true"
          className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
        />
      </div>

      {error ? (
        <p className="mt-1.5 flex items-center gap-1 text-xs font-medium text-rose-600">
          <AlertCircle className="h-3.5 w-3.5" />
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1.5 text-xs text-slate-400">{hint}</p>
      ) : null}
    </div>
  )
}
