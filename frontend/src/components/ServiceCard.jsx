import { BadgeCheck, Clock3, MapPin, Sparkles, Star } from 'lucide-react'

import Button from './Button'
import { StatusPill } from './DashboardParts'
import { formatAmount, formatRelative } from '../utils/format'

export default function ServiceCard({
  service,
  onRequest,
  actionLabel = 'Request booking',
  busy = false,
  showActions = true,
}) {
  const rating = Number(service.rating) || 0
  const reviewCount = Number(service.review_count) || 0
  const image = service.image_urls?.[0]
  const location = [service.area, service.city].filter(Boolean).join(', ') || service.pin_code || 'Location not set'

  return (
    <article className="card flex h-full flex-col overflow-hidden transition duration-300 hover:-translate-y-1 hover:border-teal-200 hover:shadow-lift">
      <div className="h-36 w-full overflow-hidden bg-gradient-to-br from-teal-50 to-slate-100">
        {image ? (
          <img src={image} alt="" className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full items-center justify-center text-teal-300">
            <Sparkles className="h-9 w-9" />
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="pill bg-slate-100 text-slate-600">{service.category_name || service.category || 'Service'}</span>
          <StatusPill status={service.availability || 'Available now'} />
        </div>

        <h3 className="mt-3 font-display text-base font-bold leading-snug text-navy-900">
          {service.title}
        </h3>

        {service.description && (
          <p className="muted mt-1.5 line-clamp-2 text-xs">{service.description}</p>
        )}

        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-400">
          <span className="flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5 text-teal-600" />
            {location}
          </span>
          <span className="flex items-center gap-1">
            <Clock3 className="h-3.5 w-3.5 text-teal-600" />
            {formatRelative(service.created_at)}
          </span>
        </div>

        <div className="mt-4 flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Starting at</p>
            <p className="font-display text-base font-bold text-navy-900">
              {formatAmount(service.price, service.pricing_type || service.price_unit)}
            </p>
          </div>
          <span className="flex items-center gap-1 text-xs font-bold text-amber-700">
            <Star className={`h-3.5 w-3.5 ${rating > 0 ? 'fill-current' : ''}`} />
            {rating > 0 ? `${rating.toFixed(1)} (${reviewCount})` : 'New'}
          </span>
        </div>

        {service.provider_name && (
          <p className="mt-3 flex items-center gap-1 text-[11px] font-semibold text-slate-500">
            {service.provider_name}
            <BadgeCheck className="h-3.5 w-3.5 text-teal-600" aria-label="Verified provider" />
          </p>
        )}

        {showActions && onRequest && (
          <div className="mt-4">
            <Button size="sm" fullWidth onClick={() => onRequest(service)} disabled={busy}>
              {busy ? 'Sending…' : actionLabel}
            </Button>
          </div>
        )}
      </div>
    </article>
  )
}
