import { CalendarDays, MapPin, Package, Star } from 'lucide-react'

import Button from './Button'
import { StatusPill } from './DashboardParts'
import { displayStatus, formatAmount, formatDate, formatRelative } from '../utils/format'

export function RentalCard({ rental, onRequest, actionLabel = 'Request rental', busy = false, showActions = true }) {
  const image = rental.image_urls?.[0]
  const location = [rental.area, rental.city].filter(Boolean).join(', ') || rental.pin_code || 'Location not set'

  return (
    <article className="card flex h-full flex-col overflow-hidden transition duration-300 hover:-translate-y-1 hover:border-teal-200 hover:shadow-lift">
      <div className="h-36 w-full overflow-hidden bg-gradient-to-br from-slate-100 to-teal-50">
        {image ? (
          <img src={image} alt="" className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full items-center justify-center text-teal-300">
            <Package className="h-9 w-9" />
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="pill bg-slate-100 text-slate-600">{rental.category}</span>
          <StatusPill status={displayStatus(rental.status || 'AVAILABLE')} />
        </div>

        <h3 className="mt-3 font-display text-base font-bold leading-snug text-navy-900">
          {rental.item_name || rental.title}
        </h3>
        {rental.description && <p className="muted mt-1.5 line-clamp-2 text-xs">{rental.description}</p>}

        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-400">
          <span className="flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5 text-teal-600" />
            {location}
          </span>
          <span className="flex items-center gap-1">
            <CalendarDays className="h-3.5 w-3.5 text-teal-600" />
            {formatDate(rental.available_from) !== '—' || formatDate(rental.available_to) !== '—'
              ? `${formatDate(rental.available_from)} – ${formatDate(rental.available_to)}`
              : formatRelative(rental.created_at)}
          </span>
        </div>

        <div className="mt-4 flex items-end justify-between gap-3 border-t border-slate-100 pt-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Rental price</p>
            <p className="font-display text-base font-bold text-navy-900">
              {formatAmount(rental.price || rental.price_per_day, rental.pricing_period)}
            </p>
          </div>
          {rental.owner_name && (
            <p className="flex items-center gap-1 text-[11px] font-semibold text-slate-500">
              {rental.owner_name}
              <Star className="h-3.5 w-3.5 text-amber-500" />
            </p>
          )}
        </div>

        {showActions && onRequest && (
          <div className="mt-4">
            <Button size="sm" fullWidth onClick={() => onRequest(rental)} disabled={busy}>
              {busy ? 'Sending…' : actionLabel}
            </Button>
          </div>
        )}
      </div>
    </article>
  )
}

export function RentalRequestCard({ request, perspective, onStatus, onWithdraw, busy = false }) {
  const isOwner = perspective === 'received'
  const actions = isOwner
    ? request.status === 'PENDING'
      ? ['ACCEPTED', 'REJECTED']
      : request.status === 'ACCEPTED'
        ? ['COMPLETED', 'CANCELLED']
        : []
    : request.status === 'PENDING'
      ? ['CANCELLED']
      : []

  const labels = {
    ACCEPTED: 'Accept',
    REJECTED: 'Reject',
    COMPLETED: 'Complete',
    CANCELLED: 'Cancel',
  }

  return (
    <article className="rounded-xl border border-slate-100 p-4 transition hover:border-teal-200 hover:bg-teal-50/20">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-display text-[15px] font-bold text-navy-900">
            {request.listing_title || 'Rental item'}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            {isOwner ? `Requested by ${request.customer_name}` : `Owner: ${request.owner_name}`}
          </p>
        </div>
        <StatusPill status={displayStatus(request.status)} />
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-400">
        <span className="flex items-center gap-1">
          <CalendarDays className="h-3.5 w-3.5 text-teal-600" />
          {formatDate(request.start_date)} – {formatDate(request.end_date)}
        </span>
        <span>Qty {request.quantity || 1}</span>
        <span className="font-semibold text-navy-800">{formatAmount(request.quoted_amount)}</span>
        <span>{formatRelative(request.created_at)}</span>
      </div>

      {request.message && <p className="muted mt-2 text-xs">{request.message}</p>}

      {actions.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
          {actions.map((status) => (
            <button
              key={status}
              type="button"
              disabled={busy}
              onClick={() => (status === 'CANCELLED' && !isOwner ? onWithdraw?.(request) : onStatus?.(request, status))}
              className={`rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition disabled:opacity-50 ${
                ['REJECTED', 'CANCELLED'].includes(status)
                  ? 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                  : 'bg-teal-50 text-teal-700 hover:bg-teal-100'
              }`}
            >
              {labels[status]}
            </button>
          ))}
        </div>
      )}
    </article>
  )
}

export default RentalCard
