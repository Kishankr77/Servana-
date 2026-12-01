import { useState } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  Loader2,
  Search,
} from 'lucide-react'

import DashboardLayout from '../../components/DashboardLayout'
import InputField from '../../components/InputField'
import SelectField from '../../components/SelectField'
import Toast from '../../components/Toast'
import ProfileAvatar from '../../components/ProfileAvatar'
import {
  DataTable,
  PageHeader,
  SectionCard,
  StatCard,
  StatusPill,
  TableCell,
  TableRow,
} from '../../components/DashboardParts'
import { LoadingState } from '../../components/StateViews'
import useApiList from '../../hooks/useApiList'
import { getApiErrorMessage, jobsService } from '../../services/api'
import { displayStatus, formatRelative } from '../../utils/format'

const statusOptions = [
  'SUBMITTED',
  'UNDER_REVIEW',
  'SHORTLISTED',
  'ACCEPTED',
  'REJECTED',
  'WITHDRAWN',
  'COMPLETED',
]

const reviewActions = ['UNDER_REVIEW', 'SHORTLISTED', 'ACCEPTED', 'REJECTED']

export default function EmployerApplications() {
  const [status, setStatus] = useState('')
  const [query, setQuery] = useState('')
  const [toast, setToast] = useState('')
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState(null)

  const {
    items: applications,
    setItems,
    loading,
    error: listError,
    reload,
  } = useApiList(() => jobsService.applications(), [], 'Unable to load applications.')

  const updateStatus = async (application, nextStatus) => {
    setBusyId(application.id)
    setError('')
    try {
      const updated = await jobsService.updateApplication(application.id, { status: nextStatus })
      setItems((current) =>
        current.map((item) =>
          item.id === application.id ? { ...item, ...updated, status: updated?.status || nextStatus } : item,
        ),
      )
      setToast(`Application from ${application.worker_name || 'this worker'} is now ${displayStatus(nextStatus).toLowerCase()}.`)
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Unable to update this application.'))
    } finally {
      setBusyId(null)
    }
  }

  const normalizedQuery = query.trim().toLowerCase()
  const visible = applications.filter((application) => {
    const matchesStatus = !status || application.status === status
    const matchesQuery =
      !normalizedQuery ||
      [application.worker_name, application.job_title, application.employee_id]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(normalizedQuery)
    return matchesStatus && matchesQuery
  })

  const counts = statusOptions.reduce((result, option) => {
    result[option] = applications.filter((item) => item.status === option).length
    return result
  }, {})

  return (
    <DashboardLayout
      role="employer"
      title="Applications"
      subtitle="Review candidates, move them through your pipeline and hire with confidence."
    >
      <Toast message={toast} onClose={() => setToast('')} />

      <PageHeader
        eyebrow="Hiring"
        title="Candidate applications"
        description="Every application is fetched directly from your job posts."
      />

      {error && (
        <div className="mb-5 flex items-center gap-3 rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <AlertCircle className="h-5 w-5 shrink-0" />
          {error}
        </div>
      )}

      {loading ? (
        <LoadingState label="Loading candidate applications…" />
      ) : listError ? (
        <div className="card flex items-center gap-3 border-rose-100 bg-rose-50 p-5 text-sm text-rose-700">
          <AlertCircle className="h-5 w-5 shrink-0" />
          {listError}
        </div>
      ) : (
        <div className="space-y-6 animate-fade-up">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="New" value={counts.SUBMITTED} icon={FileText} tone="amber" />
            <StatCard label="Under review" value={counts.UNDER_REVIEW} icon={Search} tone="sky" />
            <StatCard label="Shortlisted" value={counts.SHORTLISTED} icon={CheckCircle2} tone="violet" />
            <StatCard label="Accepted" value={counts.ACCEPTED} icon={CheckCircle2} tone="teal" />
          </div>

          <SectionCard
            title="All applications"
            description="Update a status to keep candidates informed of your decision."
            action={
              <div className="flex flex-wrap items-center gap-2">
                <InputField
                  name="application-search"
                  placeholder="Search worker or job"
                  icon={Search}
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  className="w-52"
                />
                <SelectField
                  name="application-status"
                  options={statusOptions}
                  placeholder="All statuses"
                  value={status}
                  onChange={(event) => setStatus(event.target.value)}
                  className="w-44"
                />
                <button
                  type="button"
                  onClick={reload}
                  className="rounded-xl px-2 py-2 text-xs font-bold text-teal-700 hover:bg-teal-50"
                >
                  Refresh
                </button>
              </div>
            }
          >
            <DataTable
              headers={['Applicant', 'Job', 'Application', 'Status', 'Received', 'Review actions']}
              empty={applications.length === 0 ? 'No applications yet. Post a job to start receiving them.' : 'No applications match these filters.'}
            >
              {visible.map((application) => (
                <TableRow key={application.id}>
                  <TableCell>
                    <div className="flex items-center gap-2.5">
                      <ProfileAvatar name={application.worker_name || 'Worker'} size="sm" tone="teal" />
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-navy-800">
                          {application.worker_name || 'Worker'}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          ID {application.employee_id || application.worker_id || '—'}
                        </p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="min-w-[170px]">
                    <span className="block truncate font-semibold text-navy-800">
                      {application.job_title || 'Job'}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {application.job_city || 'Location not set'}
                    </span>
                  </TableCell>
                  <TableCell className="max-w-[240px]">
                    <span className="block truncate text-xs text-slate-500">
                      Experience: {application.experience || 'Not provided'}
                    </span>
                    {application.cover_message && (
                      <span className="mt-1 block truncate text-[11px] text-slate-400" title={application.cover_message}>
                        “{application.cover_message}”
                      </span>
                    )}
                    {application.resume && (
                      <a
                        href={application.resume}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-teal-700 hover:underline"
                      >
                        <FileText className="h-3 w-3" /> View resume
                      </a>
                    )}
                  </TableCell>
                  <TableCell>
                    <StatusPill status={displayStatus(application.status)} />
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-xs text-slate-400">
                    {formatRelative(application.created_at)}
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1.5">
                      {reviewActions
                        .filter((option) => option !== application.status)
                        .map((option) => (
                          <button
                            key={option}
                            type="button"
                            disabled={busyId === application.id}
                            onClick={() => updateStatus(application, option)}
                            className={`rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition disabled:opacity-50 ${
                              option === 'REJECTED'
                                ? 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                                : option === 'ACCEPTED'
                                  ? 'bg-teal-600 text-white hover:bg-teal-700'
                                  : 'bg-slate-100 text-navy-700 hover:bg-slate-200'
                            }`}
                          >
                            {displayStatus(option)}
                          </button>
                        ))}
                      {busyId === application.id && <Loader2 className="h-3.5 w-3.5 animate-spin text-teal-600" />}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </DataTable>
          </SectionCard>
        </div>
      )}
    </DashboardLayout>
  )
}
