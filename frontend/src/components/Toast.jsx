import { useEffect, useRef } from 'react'
import { CheckCircle2, X } from 'lucide-react'

export default function Toast({ message, onClose, title = 'Updated' }) {
  const closeRef = useRef(onClose)

  useEffect(() => {
    closeRef.current = onClose
  }, [onClose])

  useEffect(() => {
    if (!message) return undefined
    const timer = setTimeout(() => closeRef.current?.(), 3200)
    return () => clearTimeout(timer)
  }, [message])

  if (!message) return null

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-6 right-6 z-[60] flex max-w-sm items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-lift"
    >
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
        <CheckCircle2 className="h-4 w-4" />
      </span>
      <div className="flex-1">
        <p className="text-[13px] font-bold text-navy-900">{title}</p>
        <p className="mt-0.5 text-xs leading-5 text-slate-500">{message}</p>
      </div>
      <button
        type="button"
        onClick={onClose}
        aria-label="Dismiss notification"
        className="text-slate-400 transition hover:text-navy-800"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  )
}
