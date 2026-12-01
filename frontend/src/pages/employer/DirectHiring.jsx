import { useState } from 'react'
import {
  AlertCircle,
  BriefcaseBusiness,
  Loader2,
  MapPin,
  Send,
  X,
} from 'lucide-react'

import DashboardLayout from '../../components/DashboardLayout'
import Button from '../../components/Button'
import InputField from '../../components/InputField'
import SearchBar from '../../components/SearchBar'
import SelectField from '../../components/SelectField'
import Toast from '../../components/Toast'
import WorkerCard from '../../components/WorkerCard'
import {
  DataTable,
  PageHeader,
  SectionCard,
  StatCard,
  StatusPill,
  TableCell,
  TableRow,
} from '../../components/DashboardParts'
import { EmptyState, LoadingState } from '../../components/StateViews'
import useApiList from '../../hooks/useApiList'
import {
  getApiErrorMessage,
  hiringService,
  jobsService,
  workerService,
} from '../../services/api'
import { displayStatus, formatAmount, formatDate, formatRelative, splitSkills } from '../../utils/format'

const paymentTypes = ['Per hour', 'Per day', 'Per month']

const initialOffer = {
  work_title: '',
  work_description: '',
  salary: '',
  payment_type: 'Per day',
  city: '',
  state: '',
  area: '',
  pin_code: '',
  start_date: '',
  duration: '',
  working_hours: '',
  message: '',
  job: '',
}

function toCardWorker(worker) {
  return {
    ...worker,
    name: worker.full_name,
    location: [worker.area, worker.city].filter(Boolean).join(', ') || 'Location not set',
    skills: splitSkills(worker.skills),
    rating: Number(worker.rating) > 0 ? Number(worker.rating).toFixed(1) : 'New',
    completed: worker.completed_jobs || 0,
    verification_status: worker.verification_status || 'Not verified',
    rate: worker.expected_salary ? Number(worker.expected_salary) : 'Negotiable',
    rateUnit: worker.wage_type?.replace('Per ', '').toLowerCase() || 'day',
    availability: worker.availability || 'Availability not set',
    verified: worker.verification_status === 'Verified',
    online: worker.availability === 'Available now',
    tone: 'teal',
  }
}

export default function DirectHiring() {
  const [filters, setFilters] = useState({ skill: '', location: '', pincode: '' })
  const [selected, setSelected] = useState(null)
  const [offer, setOffer] = useState(initialOffer)
  const [toast, setToast] = useState('')
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)

  const {
    items: workers,
    loading: workersLoading,
    error: workersError,
  } = useApiList(
    () =>
      workerService.list({
        skill: filters.skill || undefined,
        city: filters.location || undefined,
        pin: filters.pincode || undefined,
      }),
    [filters.skill, filters.location, filters.pincode],
    'Unable to load the worker directory.',
  )

  const {
    items: requests,
    setItems: setRequests,
    loading: requestsLoading,
    error: requestsError,
    reload,
  } = useApiList(() => hiringService.list(), [], 'Unable to load hiring requests.')

  const { items: jobs } = useApiList(() => jobsService.list(), [], 'Unable to load your jobs.')

  const updateOffer = (event) => {
    const { name, value } = event.target
    setOffer((current) => ({ ...current, [name]: value }))
    setError('')
  }

  const openOffer = (worker) => {
    setSelected(worker)
    setOffer((current) => ({
      ...current,
      work_title: current.work_title || worker.profession || '',
      city: current.city || worker.city || '',
      state: current.state || worker.state || '',
      area: current.area || worker.area || '',
      pin_code: current.pin_code || worker.pin_code || '',
      salary: current.salary || worker.expected_salary || '',
    }))
    setError('')
  }

  const sendOffer = async (event) => {
    event.preventDefault()
    if (!selected) return
    if (!offer.work_title.trim()) {
      setError('Enter a title for this work.')
      return
    }
    if (!offer.salary || Number(offer.salary) <= 0) {
      setError('Enter a salary greater than zero.')
      return
    }
    if (!offer.payment_type) {
      setError('Select a payment type.')
      return
    }
    if (!/^\d{6}$/.test(offer.pin_code)) {
      setError('Enter a valid 6-digit PIN code.')
      return
    }

    setSending(true)
    setError('')
    try {
      const created = await hiringService.send({
        worker: selected.id,
        work_title: offer.work_title.trim(),
        work_description: offer.work_description.trim(),
        message: offer.message.trim(),
        salary: Number(offer.salary),
        payment_type: offer.payment_type,
        city: offer.city.trim(),
        state: offer.state,
        area: offer.area.trim(),
        pin_code: offer.pin_code.trim(),
        start_date: offer.start_date || undefined,
        duration: offer.duration.trim(),
        working_hours: offer.working_hours.trim(),
        job: offer.job || undefined,
      })
      setRequests((current) => [created, ...current])
      setToast(`Hiring request sent to ${selected.full_name}.`)
      setSelected(null)
      setOffer(initialOffer)
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Unable to send the hiring request.'))
    } finally {
      setSending(false)
    }
  }

  const cancelRequest = async (request) => {
    setError('')
    try {
      const updated = await hiringService.withdraw(request.id)
      setRequests((current) =>
        current.map((item) =>
          item.id === request.id ? { ...item, status: updated?.status || 'CANCELLED' } : item,
        ),
      )
      setToast(`Request to ${request.worker_name || 'this worker'} was cancelled.`)
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Unable to cancel this request.'))
    }
  }

  const pendingCount = requests.filter((item) => item.status === 'PENDING').length
  const acceptedCount = requests.filter((item) => item.status === 'ACCEPTED').length

  return (
    <DashboardLayout
      role="employer"
      title="Direct hiring"
      subtitle="Invite a worker you already trust and manage every offer you send."
    >
      <Toast message={toast} onClose={() => setToast('')} />

      <PageHeader
        eyebrow="Direct hiring"
        title="Send a personal offer"
        description="Search the live worker directory, choose a profile and send a complete work offer."
      />

      {error && (
        <div className="mb-5 flex items-center gap-3 rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <AlertCircle className="h-5 w-5 shrink-0" />
          {error}
        </div>
      )}

      <div className="space-y-6 animate-fade-up">
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard label="Workers found" value={workers.length} icon={BriefcaseBusiness} tone="teal" />
          <StatCard label="Requests sent" value={requests.length} icon={Send} tone="navy" />
          <StatCard label="Awaiting reply" value={pendingCount} change={`${acceptedCount} accepted`} icon={MapPin} tone="amber" />
        </div>

        <SectionCard
          title="Choose a worker"
          description="Results come from registered worker profiles on Servana."
        >
          <SearchBar
            compact
            initialValues={filters}
            onSearch={({ skill, location, pincode }) => setFilters({ skill, location, pincode })}
          />
          {workersLoading ? (
            <LoadingState label="Finding workers…" />
          ) : workersError ? (
            <div className="mt-5 flex items-center gap-3 rounded-xl border border-rose-100 bg-rose-50 p-4 text-sm text-rose-700">
              <AlertCircle className="h-5 w-5 shrink-0" />
              {workersError}
            </div>
          ) : workers.length === 0 ? (
            <div className="mt-5">
              <EmptyState
                title="No workers found"
                description="Try a broader skill or clear the search filters."
              />
            </div>
          ) : (
            <div className="mt-6 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {workers.map((worker) => (
                <WorkerCard
                  key={worker.id}
                  worker={toCardWorker(worker)}
                  onView={openOffer}
                  onInvite={openOffer}
                />
              ))}
            </div>
          )}
        </SectionCard>

        <SectionCard
          title="Sent hiring requests"
          description="Track responses and cancel any offer that is still pending."
          action={
            <button
              type="button"
              onClick={reload}
              className="rounded-xl px-2 py-2 text-xs font-bold text-teal-700 hover:bg-teal-50"
            >
              Refresh
            </button>
          }
        >
          {requestsLoading ? (
            <LoadingState label="Loading your offers…" />
          ) : requestsError ? (
            <div className="flex items-center gap-3 rounded-xl border border-rose-100 bg-rose-50 p-4 text-sm text-rose-700">
              <AlertCircle className="h-5 w-5 shrink-0" />
              {requestsError}
            </div>
          ) : (
            <DataTable
              headers={['Worker', 'Work', 'Pay', 'Start', 'Status', 'Action']}
              empty="You have not sent any direct hiring requests yet."
            >
              {requests.map((request) => (
                <TableRow key={request.id}>
                  <TableCell className="font-semibold text-navy-800">
                    {request.worker_name || 'Worker'}
                  </TableCell>
                  <TableCell className="min-w-[180px]">
                    <span className="block truncate">{request.work_title || request.job_title || 'Work offer'}</span>
                    <span className="text-[11px] text-slate-400">
                      Sent {formatRelative(request.created_at)}
                    </span>
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    {formatAmount(request.salary, request.payment_type)}
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-xs">
                    {formatDate(request.start_date)}
                  </TableCell>
                  <TableCell>
                    <StatusPill status={displayStatus(request.status)} />
                  </TableCell>
                  <TableCell>
                    {request.status === 'PENDING' ? (
                      <button
                        type="button"
                        onClick={() => cancelRequest(request)}
                        className="rounded-lg bg-rose-50 px-2.5 py-1.5 text-[11px] font-bold text-rose-700 hover:bg-rose-100"
                      >
                        Cancel
                      </button>
                    ) : (
                      <span className="text-[11px] text-slate-400">
                        {request.booking ? `Booking #${request.booking}` : '—'}
                      </span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </DataTable>
          )}
        </SectionCard>
      </div>

      {selected && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-navy-950/60 p-4 backdrop-blur-sm">
          <form
            onSubmit={sendOffer}
            className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-6 shadow-lift sm:p-8"
          >
            <button
              type="button"
              onClick={() => setSelected(null)}
              aria-label="Close offer"
              className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-500 hover:bg-slate-200"
            >
              <X className="h-4 w-4" />
            </button>
            <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700">Direct offer</p>
            <h3 className="mt-1 font-display text-xl font-bold text-navy-900">
              Send an offer to {selected.full_name}
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              {selected.profession || 'Worker'} · {[selected.area, selected.city].filter(Boolean).join(', ')}
            </p>

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <InputField
                label="Work title"
                name="work_title"
                value={offer.work_title}
                onChange={updateOffer}
                placeholder="e.g. Apartment wiring"
                required
              />
              <SelectField
                label="Link to a job post"
                name="job"
                options={jobs.map((job) => ({ value: job.id, label: job.title }))}
                placeholder="No linked job"
                value={offer.job}
                onChange={updateOffer}
              />
              <div className="sm:col-span-2">
                <InputField
                  label="Work description"
                  name="work_description"
                  multiline
                  rows={3}
                  value={offer.work_description}
                  onChange={updateOffer}
                  placeholder="Describe the work and expectations…"
                />
              </div>
              <InputField
                label="Salary"
                name="salary"
                type="number"
                min="0"
                value={offer.salary}
                onChange={updateOffer}
                required
              />
              <SelectField
                label="Payment type"
                name="payment_type"
                options={paymentTypes}
                value={offer.payment_type}
                onChange={updateOffer}
                required
              />
              <InputField label="City" name="city" value={offer.city} onChange={updateOffer} required />
              <InputField label="State" name="state" value={offer.state} onChange={updateOffer} />
              <InputField label="Area" name="area" value={offer.area} onChange={updateOffer} />
              <InputField
                label="PIN code"
                name="pin_code"
                inputMode="numeric"
                maxLength={6}
                value={offer.pin_code}
                onChange={updateOffer}
                required
              />
              <InputField label="Start date" name="start_date" type="date" value={offer.start_date} onChange={updateOffer} />
              <InputField label="Duration" name="duration" value={offer.duration} onChange={updateOffer} placeholder="e.g. 3 days" />
              <InputField
                label="Working hours"
                name="working_hours"
                value={offer.working_hours}
                onChange={updateOffer}
                placeholder="e.g. 9 am – 5 pm"
              />
              <div className="sm:col-span-2">
                <InputField
                  label="Message to worker"
                  name="message"
                  multiline
                  rows={2}
                  value={offer.message}
                  onChange={updateOffer}
                  placeholder="Add a short personal note…"
                />
              </div>
            </div>

            {error && (
              <p className="mt-4 rounded-xl border border-rose-100 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                {error}
              </p>
            )}

            <div className="mt-6 flex flex-wrap justify-end gap-3">
              <Button variant="outline" type="button" onClick={() => setSelected(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={sending}>
                {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                Send hiring request
              </Button>
            </div>
          </form>
        </div>
      )}
    </DashboardLayout>
  )
}
