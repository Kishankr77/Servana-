import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  BriefcaseBusiness,
  CheckCircle2,
  ClipboardList,
  Clock3,
  MapPin,
  Sparkles,
  Users,
} from 'lucide-react'

import DashboardLayout from '../../components/DashboardLayout'
import Button from '../../components/Button'
import {
  ActivityList,
  ProfileCompletion,
  QuickActions,
  SectionCard,
  StatCard,
  StatusPill,
  TextLink,
} from '../../components/DashboardParts'
import { LoadingState } from '../../components/StateViews'
import { dashboardService, getApiErrorMessage } from '../../services/api'
import { formatAmount, formatRelative, splitSkills } from '../../utils/format'

function JobRow({ job }) {
  return (
    <div className="rounded-xl border border-slate-100 p-4 transition hover:border-teal-200 hover:bg-teal-50/30">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <Link
            to={`/worker/find-work?job=${job.id}`}
            className="font-display text-[15px] font-bold text-navy-900 hover:text-teal-700"
          >
            {job.title}
          </Link>
          <p className="mt-0.5 text-xs text-slate-500">
            {job.employer_name || 'Employer'}
          </p>
        </div>
        <StatusPill status={job.status} />
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-400">
        <span className="flex items-center gap-1">
          <MapPin className="h-3 w-3 text-teal-600" />
          {[job.area, job.city].filter(Boolean).join(', ')}
        </span>
        <span className="flex items-center gap-1">
          <Clock3 className="h-3 w-3 text-teal-600" />
          {formatRelative(job.created_at)}
        </span>
        <span className="flex items-center gap-1">
          <Users className="h-3 w-3 text-teal-600" />
          {job.applicant_count} applied
        </span>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {splitSkills(job.skills)
            .slice(0, 3)
            .map((skill) => (
              <span key={skill} className="pill bg-slate-100 text-slate-500">
                {skill}
              </span>
            ))}
        </div>
        <p className="text-sm font-bold text-navy-900">{formatAmount(job.pay_amount, job.pay_unit)}</p>
      </div>
    </div>
  )
}

export default function WorkerDashboard() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    dashboardService
      .employee()
      .then((payload) => {
        if (active) setData(payload)
      })
      .catch((requestError) => {
        if (active) setError(getApiErrorMessage(requestError, 'Unable to load your dashboard.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const stats = data?.stats || {}

  return (
    <DashboardLayout
      role="worker"
      title="Employee dashboard"
      subtitle="Jobs, applications and hiring requests matched to you."
      notifications={data?.notifications || []}
      unreadNotifications={data?.unread_notifications || 0}
    >
      {loading ? (
        <LoadingState label="Loading live dashboard data…" />
      ) : error ? (
        <div className="card flex items-center gap-3 border-rose-100 bg-rose-50 p-5 text-sm text-rose-700">
          <AlertCircle className="h-5 w-5 shrink-0" />
          {error}
        </div>
      ) : (
        <div className="space-y-6 animate-fade-up">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-teal-700">
                Welcome back, {data?.user?.full_name?.split(' ')[0] || 'worker'}
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-navy-900">
                Find your next local opportunity
              </h2>
            </div>
            <Button as={Link} to="/worker/find-work">
              <Sparkles className="h-4 w-4" /> Find work
            </Button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            <StatCard
              label="Available Jobs"
              value={stats.available_jobs}
              change="Open opportunities"
              icon={BriefcaseBusiness}
              tone="teal"
            />
            <StatCard
              label="Applied Jobs"
              value={stats.applied_jobs}
              change="Applications submitted"
              icon={ClipboardList}
              tone="navy"
            />
            <StatCard
              label="Pending Hiring Requests"
              value={stats.pending_hiring_requests}
              change="Awaiting your response"
              icon={Clock3}
              tone="amber"
            />
            <StatCard
              label="Accepted Jobs"
              value={stats.accepted_jobs}
              change="Offers confirmed"
              icon={CheckCircle2}
              tone="violet"
            />
            <StatCard
              label="Completed Work"
              value={stats.completed_work}
              change="Finished jobs and bookings"
              icon={Sparkles}
              tone="sky"
            />
          </div>

          <div className="grid gap-6 xl:grid-cols-3">
            <SectionCard
              title="Recommended Jobs"
              description="Matched to your skills and profile."
              className="xl:col-span-2"
              action={<TextLink to="/worker/find-work">Browse all</TextLink>}
            >
              {(data?.recommended_jobs || []).length === 0 ? (
                <p className="py-6 text-center text-sm text-slate-400">
                  No open jobs match your skills yet. Check back soon.
                </p>
              ) : (
                <div className="grid gap-3 md:grid-cols-2">
                  {data.recommended_jobs.map((job) => (
                    <JobRow key={job.id} job={job} />
                  ))}
                </div>
              )}
            </SectionCard>

            <ProfileCompletion completion={data?.profile_completion} profilePath="/worker/profile" />
          </div>

          <div className="grid gap-6 xl:grid-cols-2">
            <SectionCard
              title="Nearby Opportunities"
              description="Open work close to your saved location."
              action={<TextLink to="/worker/find-work">See more</TextLink>}
            >
              {(data?.nearby_opportunities || []).length === 0 ? (
                <p className="py-6 text-center text-sm text-slate-400">
                  Add your location to see nearby work.
                </p>
              ) : (
                <div className="space-y-3">
                  {data.nearby_opportunities.map((job) => (
                    <JobRow key={job.id} job={job} />
                  ))}
                </div>
              )}
            </SectionCard>

            <SectionCard
              title="Recent Hiring Requests"
              description="Direct invitations from employers."
              action={<TextLink to="/worker/hiring-requests">Respond now</TextLink>}
            >
              {(data?.recent_hiring_requests || []).length === 0 ? (
                <p className="py-6 text-center text-sm text-slate-400">
                  No hiring requests yet. Keep your profile complete to attract offers.
                </p>
              ) : (
                <div className="space-y-3">
                  {data.recent_hiring_requests.map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 p-3.5"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-navy-900">{item.employer_name}</p>
                        <p className="mt-0.5 truncate text-xs text-slate-500">
                          {item.job_title || 'Direct hiring request'}
                        </p>
                        <p className="mt-1 text-[11px] text-slate-400">
                          {formatRelative(item.created_at)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusPill status={item.status} />
                        {item.status === 'PENDING' && (
                          <Link
                            to="/worker/hiring-requests"
                            className="rounded-lg bg-teal-50 px-3 py-2 text-xs font-bold text-teal-700 hover:bg-teal-100"
                          >
                            Review
                          </Link>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </SectionCard>
          </div>

          <div className="grid gap-6 xl:grid-cols-3">
            <SectionCard
              title="Application Status"
              description="Where your applications stand today."
            >
              <div className="space-y-3">
                {(data?.application_status || []).map((item) => (
                  <div key={item.status} className="flex items-center gap-3">
                    <span className="w-24 shrink-0 text-xs font-semibold text-slate-500">
                      {item.label}
                    </span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-teal-500"
                        style={{
                          width: `${Math.min(100, (item.count / Math.max(1, stats.applied_jobs)) * 100)}%`,
                        }}
                      />
                    </div>
                    <span className="w-6 text-right text-xs font-bold text-navy-800">
                      {item.count}
                    </span>
                  </div>
                ))}
              </div>
            </SectionCard>

            <SectionCard title="Work Activity" description="Your latest applications and offers.">
              <ActivityList items={data?.work_activity} />
            </SectionCard>

            <QuickActions actions={data?.quick_actions} />
          </div>
        </div>
      )}
    </DashboardLayout>
  )
}
