import { BadgeCheck, Clock3, MapPin, Users } from 'lucide-react'

export default function JobCard({
  job,
  onApply,
  onSave,
  saved = false,
  applyLabel = 'Apply now',
  showActions = true,
  compact = false,
}) {
  return (
    <article
      className={`card flex h-full flex-col transition duration-300 hover:-translate-y-1 hover:border-teal-200 hover:shadow-lift ${
        compact ? 'p-4' : 'p-5'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            {job.urgent && (
              <span className="pill bg-rose-50 text-rose-700">Urgent</span>
            )}
            <span className="pill bg-slate-100 text-slate-600">{job.type}</span>
          </div>
          <h3 className="mt-3 font-display text-[17px] font-bold leading-snug text-navy-900">
            {job.title}
          </h3>
          <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-slate-500">
            {job.company}
            {job.verified && <BadgeCheck className="h-3.5 w-3.5 text-teal-600" />}
          </p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500">
        <span className="flex items-center gap-1.5">
          <MapPin className="h-3.5 w-3.5 text-teal-600" />
          {job.location}
        </span>
        <span className="flex items-center gap-1.5">
          <Clock3 className="h-3.5 w-3.5 text-teal-600" />
          {job.posted}
        </span>
      </div>

      {!compact && <p className="muted mt-3 line-clamp-2">{job.description}</p>}

      <div className="mt-4 flex flex-wrap gap-1.5">
        {job.skills.map((skill) => (
          <span
            key={skill}
            className="rounded-lg bg-teal-50 px-2.5 py-1 text-[11px] font-medium text-teal-700"
          >
            {skill}
          </span>
        ))}
      </div>

      <div className="mt-auto pt-5">
        <div className="flex items-end justify-between gap-3 border-t border-slate-100 pt-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Pay</p>
            <p className="font-display text-base font-bold text-navy-900">
              {job.pay} <span className="text-[11px] font-medium text-slate-400">{job.payUnit}</span>
            </p>
          </div>
          <span className="flex items-center gap-1 text-[11px] text-slate-400">
            <Users className="h-3.5 w-3.5" />
            {job.applicants} applied
          </span>
        </div>

        {showActions && (
          <div className="mt-4 flex gap-2">
            {onSave && (
              <button
                type="button"
                onClick={() => onSave(job)}
                className={`inline-flex h-10 shrink-0 items-center justify-center rounded-xl border px-3.5 text-sm font-semibold transition ${
                  saved
                    ? 'border-teal-300 bg-teal-50 text-teal-700'
                    : 'border-slate-200 text-navy-700 hover:border-teal-300 hover:text-teal-700'
                }`}
              >
                {saved ? 'Saved' : 'Save'}
              </button>
            )}
            <button
              type="button"
              onClick={() => onApply?.(job)}
              className="inline-flex h-10 flex-1 items-center justify-center rounded-xl bg-navy-900 text-sm font-semibold text-white transition hover:bg-navy-800"
            >
              {applyLabel}
            </button>
          </div>
        )}
      </div>
    </article>
  )
}
