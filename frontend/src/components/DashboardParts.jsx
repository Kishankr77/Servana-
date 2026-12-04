import { Children } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  BriefcaseBusiness,
  CalendarDays,
  ClipboardList,
  ClipboardCheck,
  Plus,
  Search,
  Sparkles,
  UserRound,
  Users,
} from 'lucide-react'

import { formatRelative } from '../utils/format'

const tones = {
  teal: 'bg-teal-50 text-teal-700 ring-teal-100',
  navy: 'bg-slate-100 text-navy-800 ring-slate-200',
  violet: 'bg-violet-50 text-violet-700 ring-violet-100',
  amber: 'bg-amber-50 text-amber-700 ring-amber-100',
  rose: 'bg-rose-50 text-rose-700 ring-rose-100',
  sky: 'bg-sky-50 text-sky-700 ring-sky-100',
}

const quickIcons = {
  plus: Plus,
  search: Search,
  users: Users,
  clipboard: ClipboardList,
  user: UserRound,
  calendar: CalendarDays,
  briefcase: BriefcaseBusiness,
  sparkles: Sparkles,
}

export function StatCard({ label, value, change, icon: Icon = Sparkles, tone = 'teal' }) {
  return (
    <div className="card p-5 transition hover:-translate-y-0.5 hover:shadow-lift">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">{label}</p>
          <p className="mt-2 font-display text-3xl font-bold tracking-tight text-navy-900">
            {String(value ?? 0).padStart(2, '0')}
          </p>
        </div>
        <span
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ring-1 ${
            tones[tone] || tones.teal
          }`}
        >
          <Icon className="h-5 w-5" />
        </span>
      </div>
      {change && <p className="mt-3 text-[11px] font-semibold text-slate-400">{change}</p>}
    </div>
  )
}

export function SectionCard({ title, description, action, children, className = '' }) {
  return (
    <section className={`card p-5 sm:p-6 ${className}`}>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-navy-900">{title}</h2>
          {description && <p className="mt-1 text-xs text-slate-400">{description}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  )
}

export function TextLink({ to, children }) {
  return (
    <Link
      to={to}
      className="inline-flex items-center gap-1 text-xs font-bold text-teal-700 hover:text-teal-800"
    >
      {children} <ArrowRight className="h-3.5 w-3.5" />
    </Link>
  )
}

export function StatusPill({ status }) {
  const normalized = String(status || '')
    .toLowerCase()
    .trim()
    .replace(/[\s-]+/g, '_')

  const success = [
    'accepted',
    'open',
    'completed',
    'confirmed',
    'in_progress',
    'available_now',
    'available',
  ]
  const info = ['submitted', 'under_review', 'shortlisted', 'pending', 'reviewed']
  const warning = ['paused', 'within_a_week', 'weekends_only', 'evenings_only', 'flexible']
  const danger = ['rejected', 'withdrawn', 'cancelled', 'closed', 'declined']

  let tone = 'bg-slate-100 text-slate-600'
  if (success.includes(normalized)) tone = 'bg-teal-50 text-teal-700'
  else if (info.includes(normalized)) tone = 'bg-sky-50 text-sky-700'
  else if (warning.includes(normalized)) tone = 'bg-amber-50 text-amber-700'
  else if (danger.includes(normalized)) tone = 'bg-rose-50 text-rose-700'

  return <span className={`pill ${tone}`}>{status || '—'}</span>
}

export function ProfileCompletion({ completion, profilePath }) {
  if (!completion) return null
  const missing = completion.missing || []
  return (
    <div className="card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 p-5 sm:p-6">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Profile strength
          </p>
          <h2 className="mt-1 font-display text-lg font-bold text-navy-900">
            {completion.is_complete
              ? 'Your profile is complete'
              : 'Complete your profile to get better matches'}
          </h2>
        </div>
        <div className="text-right">
          <p className="font-display text-2xl font-bold text-teal-700">{completion.percent}%</p>
          <p className="text-[11px] text-slate-400">
            {completion.completed} of {completion.total} fields
          </p>
        </div>
      </div>
      <div className="p-5 sm:p-6">
        <div
          role="progressbar"
          aria-label="Profile completion"
          aria-valuenow={completion.percent}
          aria-valuetext={`${completion.completed} of ${completion.total} fields completed`}
          className="h-2 overflow-hidden rounded-full bg-slate-100"
        >
          <div
            className="h-full rounded-full bg-gradient-to-r from-teal-500 to-teal-700 transition-all duration-500"
            style={{ width: `${completion.percent}%` }}
          />
        </div>
        {missing.length > 0 ? (
          <div className="mt-4">
            <p className="text-xs font-semibold text-slate-500">Still missing:</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {missing.slice(0, 8).map((item) => (
                <Link
                  key={item.field}
                  to={`${profilePath}#${item.field}`}
                  className="pill bg-amber-50 text-amber-700 hover:bg-amber-100"
                >
                  {item.label}
                </Link>
              ))}
              {missing.length > 8 && (
                <span className="pill bg-slate-100 text-slate-500">+{missing.length - 8} more</span>
              )}
            </div>
          </div>
        ) : (
          <p className="mt-4 text-sm text-teal-700">
            Everything is up to date. Employers can see your full profile.
          </p>
        )}
        <div className="mt-5">
          <TextLink to={profilePath}>{completion.is_complete ? 'Edit profile' : 'Update profile now'}</TextLink>
        </div>
      </div>
    </div>
  )
}

export function QuickActions({ actions = [] }) {
  return (
    <SectionCard title="Quick actions" description="The most common next steps in your workspace.">
      <div className="grid gap-3 sm:grid-cols-2">
        {actions.map((action) => {
          const Icon = quickIcons[action.icon] || Sparkles
          return (
            <Link
              key={action.label}
              to={action.link}
              className="group flex items-center gap-3 rounded-xl border border-slate-200 p-3.5 transition hover:border-teal-300 hover:bg-teal-50/40"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                <Icon className="h-[18px] w-[18px]" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-bold text-navy-900">{action.label}</span>
                <span className="block truncate text-[11px] text-slate-400">
                  {action.description}
                </span>
              </span>
              <ArrowRight className="ml-auto h-4 w-4 shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-teal-600" />
            </Link>
          )
        })}
      </div>
    </SectionCard>
  )
}

export function ActivityList({ items = [], emptyText = 'No recent activity yet.' }) {
  if (items.length === 0) {
    return <p className="py-6 text-center text-sm text-slate-400">{emptyText}</p>
  }
  return (
    <div className="space-y-1">
      {items.map((item) => (
        <Link
          key={item.id}
          to={item.link || '#'}
          className="flex items-start gap-3 rounded-xl px-2 py-3 transition hover:bg-cloud"
        >
          <span
            className={`mt-1 h-2 w-2 shrink-0 rounded-full ${
              item.status === 'ACCEPTED' || item.status === 'COMPLETED'
                ? 'bg-teal-500'
                : item.status === 'PENDING'
                  ? 'bg-amber-500'
                  : 'bg-slate-300'
            }`}
          />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[13px] font-semibold text-navy-800">
              {item.title}
            </span>
            <span className="block truncate text-[11px] text-slate-400">{item.description}</span>
          </span>
          <span className="shrink-0 text-[10px] text-slate-400">
            {formatRelative(item.timestamp)}
          </span>
        </Link>
      ))}
    </div>
  )
}

export function PageHeader({ eyebrow, title, description, actions }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && (
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-teal-700">
            {eyebrow}
          </p>
        )}
        <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-navy-900">
          {title}
        </h2>
        {description && <p className="muted mt-1">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

export function DataTable({ headers, children, empty }) {
  return (
    <div className="-mx-5 overflow-x-auto sm:mx-0">
      <table className="w-full min-w-[640px] border-collapse text-left">
        <thead>
          <tr className="border-b border-slate-100">
            {headers.map((header) => (
              <th
                key={header}
                className="whitespace-nowrap px-3 py-3 text-[10px] font-bold uppercase tracking-wider text-slate-400 first:pl-5 last:pr-5 sm:first:pl-0 sm:last:pr-0"
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {children}
        </tbody>
      </table>
      {empty && Children.count(children) === 0 && (
        <p className="px-5 py-8 text-center text-sm text-slate-400 sm:px-0">{empty}</p>
      )}
    </div>
  )
}

export function TableRow({ children }) {
  return (
    <tr className="border-b border-slate-50 last:border-0 hover:bg-cloud/60">
      {children}
    </tr>
  )
}

export function TableCell({ children, className = '' }) {
  return <td className={`px-3 py-3.5 text-[13px] text-slate-600 first:pl-5 last:pr-5 sm:first:pl-0 sm:last:pr-0 ${className}`}>{children}</td>
}

export { ClipboardCheck }
