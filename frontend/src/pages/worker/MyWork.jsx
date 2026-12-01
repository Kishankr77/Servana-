import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  BriefcaseBusiness,
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  Loader2,
  MapPin,
} from 'lucide-react'

import DashboardLayout from '../../components/DashboardLayout'
import Button from '../../components/Button'
import Toast from '../../components/Toast'
import {
  PageHeader,
  SectionCard,
  StatCard,
  StatusPill,
} from '../../components/DashboardParts'
import { EmptyState, LoadingState } from '../../components/StateViews'
import { useAuth } from '../../context/AuthContext'
import useApiList from '../../hooks/useApiList'
import { bookingService, getApiErrorMessage, jobsService } from '../../services/api'
import { displayStatus, formatAmount, formatDate, formatRelative } from '../../utils/format'

export default function MyWork() {
  const { user } = useAuth()
  const [toast, setToast] = useState('')
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState(null)

  const { items: bookings, setItems: setBookings, loading: bookingsLoading, error: bookingsError } =
    useApiList(() => bookingService.list(), [], 'Unable to load your bookings.')

  const { items: applications, loading: appsLoading, error: appsError } =
    useApiList(() => jobsService.applications(), [], 'Unable to load your accepted work.')

  const workerKeys = [user?.id, user?.profile?.id, user?.profile?.user]
    .filter((value) => value !== undefined && value !== null && value !== '')
    .map(String)
  const myBookings = bookings.filter((booking) => {
    if (workerKeys.length === 0) return true
    return [booking.worker_id, booking.worker].some(
      (value) => value !== undefined && value !== null && workerKeys.includes(String(value)),
    )
  })
  const acceptedApplications = applications.filter((item) =>
    ['ACCEPTED', 'COMPLETED'].includes(item.status),
  )

  const updateBooking = async (booking, status) => {
    setBusyId(booking.id)
    setError('')
    try {
      const updated = await bookingService.update(booking.id, { status })
      setBookings((current) =>
        current.map((item) =>
          item.id === booking.id ? { ...item, ...updated, status: updated?.status || status } : item,
        ),
      )
      setToast(`Booking marked ${displayStatus(status).toLowerCase()}.`)
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Unable to update this booking.'))
    } finally {
      setBusyId(null)
    }
  }

  const bookingAction = (booking) => {
    if (booking.status === 'PENDING') return { label: 'Confirm booking', status: 'CONFIRMED' }
    if (booking.status === 'CONFIRMED') return { label: 'Start work', status: 'IN_PROGRESS' }
    if (booking.status === 'IN_PROGRESS') return { label: 'Mark complete', status: 'COMPLETED' }
    return null
  }

  const loading = bookingsLoading || appsLoading
  const listError = bookingsError || appsError
  const completedCount =
    myBookings.filter((item) => item.status === 'COMPLETED').length +
    acceptedApplications.filter((item) => item.status === 'COMPLETED').length

  return (
    <DashboardLayout
      role="worker"
      title="My work"
      subtitle="Bookings and accepted jobs in one place."
    >
      <Toast message={toast} onClose={() => setToast('')} />

      <PageHeader
        eyebrow="Your work"
        title="Work in progress"
        description="Track what you have agreed to do and what you have already finished."
        actions={
          <Button as={Link} to="/worker/hiring-requests" variant="outline">
            <CalendarCheck className="h-4 w-4" /> Hiring requests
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
        <LoadingState label="Loading your work…" />
      ) : listError ? (
        <div className="card flex items-center gap-3 border-rose-100 bg-rose-50 p-5 text-sm text-rose-700">
          <AlertCircle className="h-5 w-5 shrink-0" />
          {listError}
        </div>
      ) : (
        <div className="space-y-6 animate-fade-up">
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard label="Your bookings" value={myBookings.length} icon={CalendarCheck} tone="teal" />
            <StatCard label="Accepted jobs" value={acceptedApplications.length} icon={BriefcaseBusiness} tone="navy" />
            <StatCard label="Completed" value={completedCount} icon={CheckCircle2} tone="violet" />
          </div>

          <SectionCard title="Your bookings" description="Confirm pending requests, then progress the work through completion.">
            {myBookings.length === 0 ? (
              <EmptyState
                title="No bookings yet"
                description="Accept a direct hiring request or receive a service booking to see it here."
              />
            ) : (
              <div className="space-y-3">
                {myBookings.map((booking) => {
                  const action = bookingAction(booking)
                  return (
                    <article
                      key={booking.id}
                      className="rounded-xl border border-slate-100 p-4 transition hover:border-teal-200 hover:bg-teal-50/30"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-display text-[15px] font-bold text-navy-900">
                              {booking.title || booking.service || 'Booked service'}
                            </p>
                            <StatusPill status={displayStatus(booking.status)} />
                          </div>
                          <p className="mt-0.5 text-xs font-medium text-slate-500">
                            {booking.employer_name || 'Employer'}
                          </p>
                          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-400">
                            <span className="flex items-center gap-1">
                              <CalendarCheck className="h-3 w-3 text-teal-600" />
                              {formatDate(booking.scheduled_for)}
                            </span>
                            <span className="flex items-center gap-1">
                              <MapPin className="h-3 w-3 text-teal-600" />
                              {[booking.area, booking.city].filter(Boolean).join(', ') || 'Location not set'}
                            </span>
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-display text-base font-bold text-navy-900">
                            {formatAmount(booking.agreed_amount)}
                          </p>
                          <p className="text-[10px] text-slate-400">
                            Booked {formatRelative(booking.created_at)}
                          </p>
                        </div>
                      </div>
                      {action && (
                        <div className="mt-3 flex justify-end border-t border-slate-100 pt-3">
                          <Button
                            size="sm"
                            disabled={busyId === booking.id}
                            onClick={() => updateBooking(booking, action.status)}
                          >
                            {busyId === booking.id && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                            {action.label}
                          </Button>
                        </div>
                      )}
                    </article>
                  )
                })}
              </div>
            )}
          </SectionCard>

          <SectionCard title="Accepted applications" description="Jobs where an employer accepted your application.">
            {acceptedApplications.length === 0 ? (
              <EmptyState
                title="No accepted applications yet"
                description="Keep applying to local roles and accepted jobs will appear here."
              />
            ) : (
              <div className="space-y-3">
                {acceptedApplications.map((application) => (
                  <div
                    key={application.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 p-4"
                  >
                    <div className="min-w-0">
                      <p className="flex items-center gap-2 font-display text-[15px] font-bold text-navy-900">
                        <ClipboardList className="h-4 w-4 text-teal-600" />
                        <span className="truncate">{application.job_title || 'Job'}</span>
                        <StatusPill status={displayStatus(application.status)} />
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {application.employer_name || 'Employer'} · {application.job_city || 'Location not set'}
                      </p>
                    </div>
                    <span className="text-[11px] text-slate-400">
                      Updated {formatRelative(application.updated_at || application.created_at)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </SectionCard>
        </div>
      )}
    </DashboardLayout>
  )
}
