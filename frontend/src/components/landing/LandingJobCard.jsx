import { BadgeCheck, Clock3, MapPin, Users } from 'lucide-react'

import GlassCard from './GlassCard'

export default function LandingJobCard({ job }) {
  return (
    <GlassCard className="group flex h-full flex-col rounded-3xl p-5 hover:-translate-y-1">
      <div className="flex flex-wrap items-center gap-2">
        {job.urgent && (
          <span className="pill border border-rose-300/15 bg-rose-400/10 text-rose-200">Urgent</span>
        )}
        <span className="pill border border-white/[0.06] bg-white/[0.04] text-slate-300">
          {job.type}
        </span>
        <span className="pill ml-auto border border-teal-300/10 bg-teal-400/[0.06] text-[10px] text-teal-200/80">
          Preview
        </span>
      </div>

      <h3 className="mt-4 font-display text-[17px] font-bold leading-snug text-white">
        {job.title}
      </h3>
      <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-slate-400">
        {job.company}
        {job.verified && <BadgeCheck className="h-3.5 w-3.5 text-teal-300" />}
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500">
        <span className="flex items-center gap-1.5">
          <MapPin className="h-3.5 w-3.5 text-teal-300" />
          {job.location}
        </span>
        <span className="flex items-center gap-1.5">
          <Clock3 className="h-3.5 w-3.5 text-teal-300" />
          {job.posted}
        </span>
      </div>

      <p className="mt-3 line-clamp-2 text-sm leading-6 text-slate-400">{job.description}</p>

      <div className="mt-4 flex flex-wrap gap-1.5">
        {job.skills.map((skill) => (
          <span
            key={skill}
            className="rounded-lg border border-teal-300/10 bg-teal-400/[0.06] px-2.5 py-1 text-[11px] font-medium text-teal-200/85"
          >
            {skill}
          </span>
        ))}
      </div>

      <div className="mt-auto pt-5">
        <div className="flex items-end justify-between gap-3 border-t border-white/[0.06] pt-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Pay</p>
            <p className="font-display text-base font-bold text-white">
              {job.pay}{' '}
              <span className="text-[11px] font-medium text-slate-500">{job.payUnit}</span>
            </p>
          </div>
          <span className="flex items-center gap-1 text-[11px] text-slate-500">
            <Users className="h-3.5 w-3.5" />
            {job.applicants} applied
          </span>
        </div>
      </div>
    </GlassCard>
  )
}
