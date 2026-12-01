import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  BriefcaseBusiness,
  CalendarCheck,
  CheckCircle2,
  Clock3,
  Loader2,
  MapPin,
  X,
} from 'lucide-react'

import DashboardLayout from '../../components/DashboardLayout'
import Button from '../../components/Button'
import ProfileAvatar from '../../components/ProfileAvatar'
import SelectField from '../../components/SelectField'
import Toast from '../../components/Toast'
import {
  PageHeader,
  SectionCard,
  StatCard,
  StatusPill,
} from '../../components/DashboardParts'
import { EmptyState, LoadingState } from '../../components/StateViews'
import useApiList from '../../hooks/useApiList'
import { getApiErrorMessage, hiringService } from '../../services/api'
import { displayStatus, formatAmount, formatDate, formatRelative } from '../../utils/format'

const statusOptions = ['PENDING', 'ACCEPTED', 'REJECTED', 'CANCELLED', 'COMPLETED']

export default function HiringRequests() {
  const navigate = useNavigate()
  const [filter, setFilter] = useState('')
  const [toast, setToast] = useState('')
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState(null)

  const {
    items: requests,
    setItems,
    loading,
    error: listError,
    reload,
  } = useApiList(() => hiringService.list(), [], 'Unable to load hiring requests.')

  const respond = async (request, status) => {
    setBusyId(request.id)
    setError('')
    try {
      const updated = await hiringService.respond(request.id, { status })
      setItems((current) =>
        current.map((item) =>
          item.id === request.id ? { ...item, ...updated, status: updated?.status || status } : item,
        ),
      )
      setToast(
        status === 'ACCEPTED'
          ? `Accepted the offer from ${request.employer_name || 'this employer'}.`
          : 'Hiring request declined.',
      )
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Unable to respond to this request.'))
    } finally {
      setBusyId(null)
    }
  }

  const visible = filter ? requests.filter((item) => item.status === filter) : requests
  const countFor = (status) => requests.filter((item) => item.status === status).length

  return (
    <DashboardLayout
      role="worker"
      title="Hiring requests"
      subtitle="Direct invitations from employers — accept the ones that fit you."
    >
      <Toast message={toast} onClose={() => setToast('')} />

      <PageHeader
        eyebrow="Direct offers"
        title="Requests from employers"
        description="Accepting a request creates a booking for the agreed work."
      />

      {error && (
        <div className="mb-5 flex items-center gap-3 rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <AlertCircle className="h-5 w-5 shrink-0" />
          {error}
        </div>
      )}

      {loading ? (
        <LoadingState label="Loading hiring requests…" />
      ) : listError ? (
        <div className="card flex items-center gap-3 border-rose-100 bg-rose-50 p-5 text-sm text-rose-700">
          <AlertCircle className="h-5 w-5 shrink-0" />
          {listError}
        </div>
      ) : (
        <div className="space-y-6 animate-fade-up">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Total requests" value={requests.length} icon={BriefcaseBusiness} tone="navy" />
            <StatCard label="Awaiting reply" value={countFor('PENDING')} icon={Clock3} tone="amber" />
            <StatCard label="Accepted" value={countFor('ACCEPTED')} icon={CheckCircle2} tone="teal" />
            <StatCard label="Completed" value={countFor('COMPLETED')} icon={CalendarCheck} tone="violet" />
          </div>

          <SectionCard
            title="All requests"
            description="Review pay, timing and location before you decide."
            action={
              <div className="flex items-center gap-2">
                <SelectField
                  name="request-status"
                  options={statusOptions}
                  placeholder="All statuses"
                  value={filter}
                  onChange={(event) => setFilter(event.target.value)}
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
            {visible.length === 0 ? (
              <EmptyState
                title={requests.length === 0 ? 'No hiring requests yet' : 'No requests match this status'}
                description="Keep your profile complete and employers can invite you directly."
                actionLabel="Find work"
                onAction={() => navigate('/worker/find-work')}
              />
            ) : (
              <div className="space-y-4">
                {visible.map((request) => (
                  <article
                    key={request.id}
                    className="rounded-2xl border border-slate-100 p-4 transition hover:border-teal-200 sm:p-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex min-w-0 items-start gap-3">
                        <ProfileAvatar name={request.employer_name || 'Employer'} tone="navy" size="md" />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-display text-[15px] font-bold text-navy-900">
                              {request.work_title || request.job_title || 'Direct hiring offer'}
                            </p>
                            <StatusPill status={displayStatus(request.status)} />
                          </div>
                          <p className="mt-0.5 text-xs font-medium text-slate-500">
                            {request.employer_name || 'Employer'}
                          </p>
                          <p className="mt-1 flex items-center gap-1 text-[11px] text-slate-400">
                            <Clock3 className="h-3 w-3" />
                            Received {formatRelative(request.created_at)}
                          </p>
                        </div>
                      </div>
                      <span className="text-right">
                        <span className="block font-display text-base font-bold text-navy-900">
                          {formatAmount(request.salary, request.payment_type)}
                        </span>
                        <span className="block text-[10px] text-slate-400">
                          {formatDate(request.start_date)}
                        </span>
                      </span>
                    </div>

                    {(request.work_description || request.message) && (
                      <p className="mt-4 rounded-xl bg-cloud px-3.5 py-3 text-[13px] leading-6 text-slate-600">
                        {request.work_description || request.message}
                      </p>
                    )}

                    <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-400">
                      <span className="flex items-center gap-1">
                        <MapPin className="h-3 w-3 text-teal-600" />
                        {[request.area, request.city, request.state].filter(Boolean).join(', ') || 'Location not set'}
                      </span>
                      {request.duration && <span>Duration: {request.duration}</span>}
                      {request.working_hours && <span>Hours: {request.working_hours}</span>}
                      {request.booking && <span>Booking #{request.booking}</span>}
                    </div>

                    {request.status === 'PENDING' && (
                      <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                        <Button
                          size="sm"
                          disabled={busyId === request.id}
                          onClick={() => respond(request, 'ACCEPTED')}
                        >
                          {busyId === request.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                          Accept offer
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={busyId === request.id}
                          onClick={() => respond(request, 'REJECTED')}
                        >
                          <X className="h-3.5 w-3.5" /> Decline
                        </Button>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}
          </SectionCard>

          <p className="text-center text-xs text-slate-400">
            Looking for more opportunities? <Link to="/worker/find-work" className="font-bold text-teal-700 hover:underline">Browse jobs</Link>
          </p>
        </div>
      )}
    </DashboardLayout>
  )
}
