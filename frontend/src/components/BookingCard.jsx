import { CalendarDays, CreditCard, MapPin, Star, X } from 'lucide-react'

import Button from './Button'
import { StatusPill } from './DashboardParts'
import { displayStatus, formatAmount, formatDate, formatRelative } from '../utils/format'

// The backend is authoritative about who can move a booking forward.
// Employers can cancel unfinished work; the service provider confirms,
// starts and completes it.
const transitionsByRole = {
  employer: {
    PENDING: ['CANCELLED'],
    CONFIRMED: ['CANCELLED'],
  },
  worker: {
    PENDING: ['CONFIRMED', 'CANCELLED'],
    CONFIRMED: ['IN_PROGRESS', 'CANCELLED'],
    IN_PROGRESS: ['COMPLETED'],
  },
}

const actionLabels = {
  CONFIRMED: 'Confirm',
  IN_PROGRESS: 'Start',
  COMPLETED: 'Complete',
  CANCELLED: 'Cancel',
}

export default function BookingCard({
  booking,
  role,
  onStatus,
  onCancel,
  onPay,
  onReview,
  busy = false,
  showPayments = false,
}) {
  const isEmployer = role === 'employer'
  const counterpart = role === 'worker'
    ? booking.employer_name || 'Employer'
    : booking.worker_name || 'Worker'
  const location = [booking.area, booking.city].filter(Boolean).join(', ') || booking.pin_code || '—'
  const transitions = transitionsByRole[role] || {}

  return (
    <article className="rounded-xl border border-slate-100 p-4 transition hover:border-teal-200 hover:bg-teal-50/20">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-display text-[15px] font-bold text-navy-900">
            {booking.title || booking.service_title || 'Service booking'}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            {counterpart}
            {booking.booking_type === 'SERVICE' && (
              <span className="ml-2 rounded-md bg-teal-50 px-1.5 py-0.5 text-[10px] font-bold text-teal-700">
                Service
              </span>
            )}
          </p>
        </div>
        <StatusPill status={displayStatus(booking.status)} />
      </div>

      {booking.description && (
        <p className="muted mt-2 line-clamp-2 text-xs">{booking.description}</p>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-slate-400">
        <span className="flex items-center gap-1">
          <CalendarDays className="h-3.5 w-3.5 text-teal-600" />
          {formatDate(booking.scheduled_for)}
        </span>
        <span className="flex items-center gap-1">
          <MapPin className="h-3.5 w-3.5 text-teal-600" />
          {location}
        </span>
        <span className="font-semibold text-navy-800">{formatAmount(booking.agreed_amount)}</span>
        <span>Booked {formatRelative(booking.created_at)}</span>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
        {(transitions[booking.status] || []).map((status) => (
          <button
            key={status}
            type="button"
            disabled={busy}
            onClick={() => (status === 'CANCELLED' ? onCancel?.(booking) : onStatus?.(booking, status))}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition disabled:opacity-50 ${
              status === 'CANCELLED'
                ? 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                : 'bg-teal-50 text-teal-700 hover:bg-teal-100'
            }`}
          >
            {status === 'CANCELLED' && <X className="h-3 w-3" />}
            {actionLabels[status] || displayStatus(status)}
          </button>
        ))}

        {showPayments && isEmployer && booking.status !== 'CANCELLED' && Number(booking.agreed_amount) > 0 && onPay && (
          <button
            type="button"
            disabled={busy}
            onClick={() => onPay(booking)}
            className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1.5 text-[11px] font-bold text-navy-700 transition hover:bg-slate-200 disabled:opacity-50"
          >
            <CreditCard className="h-3 w-3" />
            Payment
          </button>
        )}

        {booking.status === 'COMPLETED' && onReview && (
          <button
            type="button"
            disabled={busy}
            onClick={() => onReview(booking)}
            className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2.5 py-1.5 text-[11px] font-bold text-amber-700 transition hover:bg-amber-100 disabled:opacity-50"
          >
            <Star className="h-3 w-3" />
            Review
          </button>
        )}

        {busy && <span className="text-[11px] font-semibold text-teal-700">Updating…</span>}
      </div>
    </article>
  )
}
