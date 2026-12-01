import { BadgeCheck, CalendarCheck, MapPin, Star } from 'lucide-react'
import ProfileAvatar from './ProfileAvatar'
import Button from './Button'

function formatRate(worker) {
  if (worker.rateUnit === 'volunteer') return 'Volunteer'
  return `₹${worker.rate} / ${worker.rateUnit}`
}

export default function WorkerCard({ worker, onView, onInvite, showActions = true }) {
  return (
    <article className="card flex h-full flex-col p-5 transition duration-300 hover:-translate-y-1 hover:border-teal-200 hover:shadow-lift">
      <div className="flex items-start gap-3.5">
        <ProfileAvatar name={worker.name} tone={worker.tone} size="lg" online />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <h3 className="truncate font-display text-base font-bold text-navy-900">
              {worker.name}
            </h3>
            {worker.verified && (
              <BadgeCheck className="h-4 w-4 shrink-0 text-teal-600" aria-label="Verified" />
            )}
          </div>
          <p className="mt-0.5 truncate text-[13px] font-medium text-slate-600">
            {worker.profession}
          </p>
          <p className="mt-1.5 flex items-center gap-1 text-xs text-slate-400">
            <MapPin className="h-3.5 w-3.5" />
            {worker.location}
          </p>
        </div>
        <span className="pill shrink-0 bg-amber-50 text-amber-700">
          <Star className="h-3 w-3 fill-current" />
          {worker.rating}
        </span>
      </div>

      <div className="mt-4 flex flex-wrap gap-1.5">
        {worker.skills.map((skill) => (
          <span
            key={skill}
            className="rounded-lg bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-600"
          >
            {skill}
          </span>
        ))}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-cloud px-3.5 py-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Experience</p>
          <p className="mt-1 text-xs font-semibold text-navy-800">{worker.experience}</p>
        </div>
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Starting at</p>
          <p className="mt-1 text-xs font-semibold text-navy-800">{formatRate(worker)}</p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
        <span className="pill bg-teal-50 text-teal-700">
          <span className="h-1.5 w-1.5 rounded-full bg-teal-500" />
          {worker.availability}
        </span>
        <span
          className={`pill ${worker.verified ? 'bg-teal-50 text-teal-700' : 'bg-slate-100 text-slate-500'}`}
        >
          {worker.verification_status || (worker.verified ? 'Verified' : 'Not verified')}
        </span>
        <span className="flex items-center gap-1 text-[11px] text-slate-400">
          <CalendarCheck className="h-3.5 w-3.5" />
          {worker.completed} jobs done
        </span>
      </div>

      {showActions && (
        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <Button variant="outline" size="sm" onClick={() => onView?.(worker)}>
            View profile
          </Button>
          <Button size="sm" onClick={() => onInvite?.(worker)}>
            Invite worker
          </Button>
        </div>
      )}
    </article>
  )
}
