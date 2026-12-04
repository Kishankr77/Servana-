import { Loader2, SearchX } from 'lucide-react'
import Button from './Button'

export function LoadingState({ label = 'Loading local results…' }) {
  return (
    <div className="card p-8" role="status" aria-live="polite">
      <div className="flex items-center gap-3 text-sm font-semibold text-navy-800">
        <Loader2 aria-hidden="true" className="h-5 w-5 text-teal-600 motion-safe:animate-spin" />
        {label}
      </div>
      <div aria-hidden="true" className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((item) => (
          <div key={item} className="space-y-3 rounded-2xl border border-slate-100 p-4">
            <div className="skeleton h-11 w-11 rounded-full" />
            <div className="skeleton h-4 w-2/3" />
            <div className="skeleton h-3 w-1/2" />
            <div className="skeleton h-16 w-full" />
          </div>
        ))}
      </div>
    </div>
  )
}

export function EmptyState({ title, description, actionLabel, onAction }) {
  return (
    <div className="card flex flex-col items-center px-6 py-16 text-center">
      <span className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-teal-700">
        <SearchX className="h-6 w-6" />
      </span>
      <h3 className="font-display text-lg font-bold text-navy-900">{title}</h3>
      <p className="muted mt-2 max-w-sm">{description}</p>
      {actionLabel && onAction && (
        <Button variant="outline" className="mt-6" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </div>
  )
}
