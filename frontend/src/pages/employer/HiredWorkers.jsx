import {
  AlertCircle,
  BriefcaseBusiness,
  CheckCircle2,
  MapPin,
  UserCheck,
} from 'lucide-react'

import DashboardLayout from '../../components/DashboardLayout'
import ProfileAvatar from '../../components/ProfileAvatar'
import {
  PageHeader,
  SectionCard,
  StatCard,
  StatusPill,
} from '../../components/DashboardParts'
import { EmptyState, LoadingState } from '../../components/StateViews'
import useApiList from '../../hooks/useApiList'
import { hiringService, jobsService } from '../../services/api'
import { displayStatus, formatAmount, formatDate } from '../../utils/format'

const hiredStatuses = ['ACCEPTED', 'COMPLETED']

function loadHiredWorkers() {
  return Promise.all([jobsService.applications(), hiringService.list()]).then(
    ([applications, requests]) => {
      const fromApplications = (applications || [])
        .filter((item) => hiredStatuses.includes(item.status))
        .map((item) => ({
          id: `application-${item.id}`,
          workerKey: String(item.worker_id || item.worker || item.employee_id || item.worker_name || item.id),
          worker_id: item.worker_id || item.worker || item.employee_id,
          name: item.worker_name || 'Worker',
          job_title: item.job_title || 'Job application',
          source: 'Job application',
          pay_amount: null,
          pay_unit: '',
          location: item.job_city || '',
          status: item.status,
          date: item.updated_at || item.created_at,
        }))

      const fromRequests = (requests || [])
        .filter((item) => hiredStatuses.includes(item.status))
        .map((item) => ({
          id: `request-${item.id}`,
          workerKey: String(item.worker_id || item.worker || item.employee_id || item.worker_name || item.id),
          worker_id: item.worker_id || item.worker || item.employee_id,
          name: item.worker_name || 'Worker',
          job_title: item.work_title || item.job_title || 'Direct hiring',
          source: 'Direct hiring',
          pay_amount: item.salary,
          pay_unit: item.payment_type || '',
          location: [item.area, item.city].filter(Boolean).join(', '),
          status: item.status,
          date: item.updated_at || item.created_at,
        }))

      const merged = new Map()
      ;[...fromApplications, ...fromRequests].forEach((worker) => {
        if (!merged.has(worker.workerKey) || worker.pay_amount) {
          merged.set(worker.workerKey, worker)
        }
      })
      return Array.from(merged.values())
    },
  )
}

export default function HiredWorkers() {
  const { items: hired, loading, error, reload } = useApiList(
    loadHiredWorkers,
    [],
    'Unable to load your hired workers.',
  )

  const completedCount = hired.filter((worker) => worker.status === 'COMPLETED').length
  const activeCount = hired.filter((worker) => worker.status === 'ACCEPTED').length

  return (
    <DashboardLayout
      role="employer"
      title="Hired workers"
      subtitle="Everyone you have accepted from applications and direct offers."
    >
      <PageHeader
        eyebrow="Your team"
        title="Workers you hired"
        description="Built from accepted applications and accepted direct hiring requests."
        actions={
          <button
            type="button"
            onClick={reload}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-navy-800 transition hover:border-teal-300 hover:text-teal-700"
          >
            Refresh
          </button>
        }
      />

      {loading ? (
        <LoadingState label="Loading hired workers…" />
      ) : error ? (
        <div className="card flex items-center gap-3 border-rose-100 bg-rose-50 p-5 text-sm text-rose-700">
          <AlertCircle className="h-5 w-5 shrink-0" />
          {error}
        </div>
      ) : (
        <div className="space-y-6 animate-fade-up">
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard label="Hired workers" value={hired.length} icon={UserCheck} tone="teal" />
            <StatCard label="Active" value={activeCount} icon={BriefcaseBusiness} tone="navy" />
            <StatCard label="Completed" value={completedCount} icon={CheckCircle2} tone="violet" />
          </div>

          <SectionCard
            title="Your hires"
            description="Unique workers accepted through either hiring path."
          >
            {hired.length === 0 ? (
              <EmptyState
                title="No hired workers yet"
                description="Accept an application or a direct hiring request and that worker will appear here."
              />
            ) : (
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {hired.map((worker) => (
                  <article
                    key={worker.id}
                    className="rounded-2xl border border-slate-100 p-4 transition hover:border-teal-200 hover:bg-teal-50/30"
                  >
                    <div className="flex items-start gap-3">
                      <ProfileAvatar
                        name={worker.name}
                        src={worker.profile_picture}
                        tone="teal"
                        size="md"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="truncate font-display text-[15px] font-bold text-navy-900">
                            {worker.name}
                          </p>
                          <StatusPill status={displayStatus(worker.status)} />
                        </div>
                        <p className="mt-0.5 truncate text-xs font-medium text-slate-500">
                          {worker.job_title}
                        </p>
                        <p className="mt-1 flex items-center gap-1 text-[11px] text-slate-400">
                          <MapPin className="h-3 w-3" />
                          {worker.location || 'Location not set'}
                        </p>
                      </div>
                    </div>
                    <div className="mt-4 flex items-center justify-between gap-3 border-t border-slate-100 pt-3">
                      <span className="pill bg-slate-100 text-slate-500">{worker.source}</span>
                      <span className="text-right">
                        <span className="block text-sm font-bold text-navy-900">
                          {formatAmount(worker.pay_amount, worker.pay_unit)}
                        </span>
                        <span className="block text-[10px] text-slate-400">
                          {formatDate(worker.date)}
                        </span>
                      </span>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </SectionCard>
        </div>
      )}
    </DashboardLayout>
  )
}
