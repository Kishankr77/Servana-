import { BadgeCheck, CalendarCheck, MapPin, Star } from 'lucide-react'

import GlassCard from './GlassCard'
import ProfileAvatar from '../ProfileAvatar'

function formatRate(worker) {
  if (worker.rateUnit === 'volunteer') return 'Volunteer'
  return `₹${worker.rate} / ${worker.rateUnit}`
}

export default function LandingWorkerCard({ worker }) {
  return (
    <GlassCard className="group flex h-full flex-col rounded-3xl p-5 hover:-translate-y-1">
      <div className="flex items-start gap-3.5">
        <ProfileAvatar name={worker.name} tone={worker.tone} size="lg" ring />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <h3 className="truncate font-display text-base font-bold text-white">{worker.name}</h3>
            {worker.verified && (
              <BadgeCheck className="h-4 w-4 shrink-0 text-teal-300" aria-label="Verified" />
            )}
          </div>
          <p className="mt-0.5 truncate text-[13px] font-medium text-slate-400">
            {worker.profession}
          </p>
          <p className="mt-1.5 flex items-center gap-1 text-xs text-slate-500">
            <MapPin className="h-3.5 w-3.5" />
            {worker.location}
          </p>
        </div>
        <span className="pill shrink-0 border border-amber-300/10 bg-amber-400/10 text-amber-200">
          <Star className="h-3 w-3 fill-current" />
          {worker.rating}
        </span>
      </div>

      <div className="mt-4 flex flex-wrap gap-1.5">
        {worker.skills.map((skill) => (
          <span
            key={skill}
            className="rounded-lg border border-white/[0.06] bg-white/[0.04] px-2.5 py-1 text-[11px] font-medium text-slate-300"
          >
            {skill}
          </span>
        ))}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl border border-white/[0.06] bg-white/[0.03] px-3.5 py-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Experience</p>
          <p className="mt-1 text-xs font-semibold text-white/85">{worker.experience}</p>
        </div>
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Starting at</p>
          <p className="mt-1 text-xs font-semibold text-white/85">{formatRate(worker)}</p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-4">
        <span className="pill bg-teal-400/10 text-teal-200">
          <span className="h-1.5 w-1.5 rounded-full bg-teal-300" />
          {worker.availability}
        </span>
        <span
          className={`pill ${
            worker.verified
              ? 'bg-teal-400/10 text-teal-200'
              : 'border border-white/[0.06] bg-white/[0.04] text-slate-400'
          }`}
        >
          {worker.verification_status || (worker.verified ? 'Verified' : 'Not verified')}
        </span>
        <span className="flex items-center gap-1 text-[11px] text-slate-500">
          <CalendarCheck className="h-3.5 w-3.5" />
          {worker.completed} demo jobs
        </span>
      </div>
    </GlassCard>
  )
}
