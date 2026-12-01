import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  FileText,
  Loader2,
  Search,
  Send,
  X,
} from 'lucide-react'

import DashboardLayout from '../../components/DashboardLayout'
import Button from '../../components/Button'
import InputField from '../../components/InputField'
import SelectField from '../../components/SelectField'
import Toast from '../../components/Toast'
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

const withdrawable = ['SUBMITTED', 'UNDER_REVIEW', 'SHORTLISTED']

export default function WorkerApplications() {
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
  } = useApiList(() => jobsService.applications(), [], 'Unable to load your applications.')

  const withdraw = async (application) => {
    if (!window.confirm(`Withdraw your application for “${application.job_title || 'this job'}”?`)) return
    setBusyId(application.id)
    setError('')
    try {
      await jobsService.withdrawApplication(application.id)
      setItems((current) =>
        current.map((item) => (item.id === application.id ? { ...item, status: 'WITHDRAWN' } : item)),
      )
      setToast('Application withdrawn.')
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Unable to withdraw this application.'))
    } finally {
      setBusyId(null)
    }
  }

  const normalizedQuery = query.trim().toLowerCase()
  const visible = applications.filter((application) => {
    const matchesStatus = !status || application.status === status
    const matchesQuery =
      !normalizedQuery ||
      [application.job_title, application.employer_name, application.job_city]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(normalizedQuery)
    return matchesStatus && matchesQuery
  })

  const countFor = (value) => applications.filter((item) => item.status === value).length

  return (
    <DashboardLayout
      role="worker"
      title="My applications"
      subtitle="Follow every application from submission to final decision."
    >
      <Toast message={toast} onClose={() => setToast('')} />

      <PageHeader
        eyebrow="Your progress"
        title="Applications you submitted"
        description="Statuses update as employers review your profile."
        actions={
          <Button as={Link} to="/worker/find-work" variant="outline">
            <Search className="h-4 w-4" /> Find more work
          </Button>
        }
      />

      {error && (
        <div className="mb-5 flex items-center gap-3 rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <AlertCircle className="h-5 w-5 shrink-0" />
          {error}
        </div>
      )}

      {loading ? (
        <LoadingState label="Loading your applications…" />
      ) : listError ? (
        <div className="card flex items-center gap-3 border-rose-100 bg-rose-50 p-5 text-sm text-rose-700">
          <AlertCircle className="h-5 w-5 shrink-0" />
          {listError}
        </div>
      ) : (
        <div className="space-y-6 animate-fade-up">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Total applied" value={applications.length} icon={Send} tone="navy" />
            <StatCard label="In review" value={countFor('SUBMITTED') + countFor('UNDER_REVIEW')} icon={ClipboardList} tone="amber" />
            <StatCard label="Shortlisted" value={countFor('SHORTLISTED')} icon={CheckCircle2} tone="violet" />
            <StatCard label="Accepted" value={countFor('ACCEPTED')} icon={CheckCircle2} tone="teal" />
          </div>

          <SectionCard
            title="Application tracker"
            description="Withdraw an application while it is still under consideration."
            action={
              <div className="flex flex-wrap items-center gap-2">
                <InputField
                  name="application-search"
                  placeholder="Search job or employer"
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
              headers={['Job', 'Employer', 'Your details', 'Status', 'Applied', 'Action']}
              empty={applications.length === 0 ? 'You have not applied to any jobs yet.' : 'No applications match these filters.'}
            >
              {visible.map((application) => (
                <TableRow key={application.id}>
                  <TableCell className="min-w-[180px]">
                    <span className="block truncate font-semibold text-navy-800">
                      {application.job_title || 'Job'}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {application.job_city || 'Location not set'}
                    </span>
                  </TableCell>
                  <TableCell>{application.employer_name || 'Employer'}</TableCell>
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
                        <FileText className="h-3 w-3" /> Resume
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
                    {withdrawable.includes(application.status) ? (
                      <button
                        type="button"
                        disabled={busyId === application.id}
                        onClick={() => withdraw(application)}
                        className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-1.5 text-[11px] font-bold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50"
                      >
                        {busyId === application.id ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <X className="h-3 w-3" />
                        )}
                        Withdraw
                      </button>
                    ) : (
                      <span className="text-[11px] text-slate-400">Final status</span>
                    )}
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
