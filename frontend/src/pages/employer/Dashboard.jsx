import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  BriefcaseBusiness,
  ClipboardList,
  MapPin,
  Plus,
  Users,
  UserCheck,
} from 'lucide-react'

import DashboardLayout from '../../components/DashboardLayout'
import ProfileAvatar from '../../components/ProfileAvatar'
import Button from '../../components/Button'
import {
  ActivityList,
  DataTable,
  ProfileCompletion,
  QuickActions,
  SectionCard,
  StatCard,
  StatusPill,
  TableCell,
  TableRow,
  TextLink,
} from '../../components/DashboardParts'
import { LoadingState } from '../../components/StateViews'
import { dashboardService, getApiErrorMessage } from '../../services/api'
import { formatDate, formatRelative, splitSkills } from '../../utils/format'

export default function EmployerDashboard() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    dashboardService
      .employer()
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
      role="employer"
      title="Employer dashboard"
      subtitle="Hiring activity, applications and local talent in one place."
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
                Welcome back, {data?.user?.full_name?.split(' ')[0] || 'employer'}
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-navy-900">
                Your hiring workspace at a glance
              </h2>
            </div>
            <Button as={Link} to="/employer/post-job">
              <Plus className="h-4 w-4" /> Post a job
            </Button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Active Job Posts"
              value={stats.active_job_posts}
              change="Open and accepting applications"
              icon={BriefcaseBusiness}
              tone="teal"
            />
            <StatCard
              label="Total Applications"
              value={stats.total_applications}
              change="Across all your job posts"
              icon={ClipboardList}
              tone="navy"
            />
            <StatCard
              label="Hired Workers"
              value={stats.hired_workers}
              change="Accepted applications and offers"
              icon={UserCheck}
              tone="violet"
            />
            <StatCard
              label="Pending Requests"
              value={stats.pending_requests}
              change="Awaiting worker response"
              icon={Users}
              tone="amber"
            />
          </div>

          <div className="grid gap-6 xl:grid-cols-3">
            <SectionCard
              title="Recent Applications"
              description="Latest candidates who applied to your posts."
              className="xl:col-span-2"
              action={<TextLink to="/employer/applications">View all</TextLink>}
            >
              <DataTable
                headers={['Applicant', 'Job', 'Status', 'Applied']}
                empty="No applications yet. Post a job to start receiving them."
              >
                {(data?.recent_applications || []).map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="font-semibold text-navy-800">
                      {item.worker_name}
                    </TableCell>
                    <TableCell>{item.job_title}</TableCell>
                    <TableCell>
                      <StatusPill status={item.status} />
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-xs text-slate-400">
                      {formatRelative(item.created_at)}
                    </TableCell>
                  </TableRow>
                ))}
              </DataTable>
            </SectionCard>

            <ProfileCompletion completion={data?.profile_completion} profilePath="/employer/profile" />
          </div>

          <div className="grid gap-6 xl:grid-cols-2">
            <SectionCard
              title="Recommended Workers"
              description="Workers registered on Servana that you can invite."
              action={<TextLink to="/employer/find-workers">Find workers</TextLink>}
            >
              {(data?.recommended_workers || []).length === 0 ? (
                <p className="py-6 text-center text-sm text-slate-400">
                  No workers have completed their profiles yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {data.recommended_workers.map((worker) => (
                    <div
                      key={worker.id}
                      className="flex items-center gap-3 rounded-xl border border-slate-100 p-3.5"
                    >
                      <ProfileAvatar
                        name={worker.full_name}
                        src={worker.profile_picture}
                        size="md"
                        tone="teal"
                        online={worker.availability === 'Available now'}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="truncate text-sm font-bold text-navy-900">
                            {worker.full_name}
                          </p>
                          <StatusPill status={worker.availability} />
                        </div>
                        <p className="truncate text-xs text-slate-500">
                          {worker.profession || worker.category || 'Worker'}
                        </p>
                        <p className="mt-1 flex items-center gap-1 truncate text-[11px] text-slate-400">
                          <MapPin className="h-3 w-3" />
                          {[worker.area, worker.city].filter(Boolean).join(', ') || 'Location not set'}
                        </p>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {splitSkills(worker.skills)
                            .slice(0, 3)
                            .map((skill) => (
                              <span key={skill} className="pill bg-slate-100 text-slate-500">
                                {skill}
                              </span>
                            ))}
                        </div>
                      </div>
                      <Link
                        to="/employer/direct-hiring"
                        className="shrink-0 rounded-lg bg-teal-50 px-3 py-2 text-xs font-bold text-teal-700 hover:bg-teal-100"
                      >
                        Invite
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </SectionCard>

            <SectionCard
              title="Recent Job Posts"
              description="Your latest opportunities and their applicant counts."
              action={<TextLink to="/employer/jobs">Manage jobs</TextLink>}
            >
              <DataTable
                headers={['Job', 'Posted', 'Applicants', 'Status']}
                empty="You have not posted a job yet."
              >
                {(data?.recent_job_posts || []).map((job) => (
                  <TableRow key={job.id}>
                    <TableCell className="font-semibold text-navy-800">{job.title}</TableCell>
                    <TableCell className="whitespace-nowrap text-xs">
                      {formatDate(job.created_at)}
                    </TableCell>
                    <TableCell>{job.applicant_count}</TableCell>
                    <TableCell>
                      <StatusPill status={job.status} />
                    </TableCell>
                  </TableRow>
                ))}
              </DataTable>
            </SectionCard>
          </div>

          <div className="grid gap-6 xl:grid-cols-2">
            <SectionCard
              title="Hiring Activity"
              description="Applications, offers and responses in chronological order."
            >
              <ActivityList items={data?.hiring_activity} />
            </SectionCard>
            <QuickActions actions={data?.quick_actions} />
          </div>
        </div>
      )}
    </DashboardLayout>
  )
}
