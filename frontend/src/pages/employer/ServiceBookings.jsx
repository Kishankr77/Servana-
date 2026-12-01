import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  AlertCircle,
  CalendarCheck,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Loader2,
  ShieldAlert,
  Star,
  X,
} from 'lucide-react'

import DashboardLayout from '../../components/DashboardLayout'
import BookingCard from '../../components/BookingCard'
import Button from '../../components/Button'
import InputField from '../../components/InputField'
import SelectField from '../../components/SelectField'
import ServiceCard from '../../components/ServiceCard'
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
import {
  bookingService,
  getApiErrorMessage,
  paymentService,
  serviceService,
} from '../../services/api'
import { displayStatus, formatAmount, formatDate, formatRelative } from '../../utils/format'

const STATUS_OPTIONS = ['PENDING', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED']

const tabs = [
  { id: 'bookings', label: 'Bookings' },
  { id: 'services', label: 'Browse services' },
  { id: 'history', label: 'History' },
  { id: 'payments', label: 'Payments' },
]

const emptyRequest = {
  service: '',
  scheduled_for: '',
  city: '',
  area: '',
  pin_code: '',
  description: '',
}

export default function ServiceBookings() {
  const { user } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const [tab, setTab] = useState('bookings')
  const [filter, setFilter] = useState('')
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const [requestForm, setRequestForm] = useState(emptyRequest)
  const [reviewDrafts, setReviewDrafts] = useState({})
  const [busyId, setBusyId] = useState(null)
  const [toast, setToast] = useState('')
  const [error, setError] = useState('')
  const [gateway, setGateway] = useState(null)

  const {
    items: bookings,
    setItems: setBookings,
    loading,
    error: listError,
    reload,
  } = useApiList(() => bookingService.list(), [], 'Unable to load bookings.')

  const { items: history } = useApiList(
    () => bookingService.list({ history: 1 }),
    [],
    'Unable to load booking history.',
  )

  const { items: payments, reload: reloadPayments } = useApiList(
    () => paymentService.history(),
    [],
    'Unable to load payment history.',
  )

  const { items: reviews, reload: reloadReviews } = useApiList(
    () => bookingService.reviews(),
    [],
    'Unable to load reviews.',
  )

  const serviceParams = { q: query, category }
  Object.keys(serviceParams).forEach((key) => {
    if (!serviceParams[key]) delete serviceParams[key]
  })

  const {
    items: services,
    loading: servicesLoading,
    error: servicesError,
    reload: reloadServices,
  } = useApiList(() => serviceService.list(serviceParams), [query, category], 'Unable to load services.')

  const { items: categories } = useApiList(
    () => serviceService.categories(),
    [],
    'Unable to load service categories.',
  )

  useEffect(() => {
    let active = true
    paymentService
      .gatewayStatus()
      .then((status) => {
        if (active) setGateway(status)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  const preselectedService = searchParams.get('service')
  useEffect(() => {
    if (!preselectedService) return
    const match = services.find((item) => String(item.id) === String(preselectedService))
    if (match) {
      setRequestForm((current) => ({
        ...current,
        service: String(match.id),
        city: match.city || current.city,
        area: match.area || current.area,
        pin_code: match.pin_code || current.pin_code,
        description: match.description || current.description,
      }))
      setTab('services')
      setError('')
    }
  }, [preselectedService, services])

  const closeRequest = () => {
    setRequestForm(emptyRequest)
    if (preselectedService) setSearchParams({})
  }

  const updateBooking = async (booking, status) => {
    setBusyId(booking.id)
    setError('')
    try {
      const updated = await bookingService.setStatus(booking.id, status)
      setBookings((current) =>
        current.map((item) => (item.id === booking.id ? { ...item, ...updated } : item)),
      )
      setToast(`Booking with ${booking.worker_name || 'this worker'} is now ${displayStatus(status).toLowerCase()}.`)
      reload()
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Unable to update this booking.'))
    } finally {
      setBusyId(null)
    }
  }

  const cancelBooking = async (booking) => {
    setBusyId(booking.id)
    setError('')
    try {
      const updated = await bookingService.cancel(booking.id)
      setBookings((current) =>
        current.map((item) => (item.id === booking.id ? { ...item, ...updated } : item)),
      )
      setToast('Booking cancelled.')
      reload()
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Unable to cancel this booking.'))
    } finally {
      setBusyId(null)
    }
  }

  const createPaymentOrder = async (booking) => {
    setBusyId(booking.id)
    setError('')
    try {
      const result = await paymentService.createOrder(booking.id)
      setToast(result?.order?.message || 'Payment order draft ready.')
      reloadPayments()
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Unable to create this payment order.'))
    } finally {
      setBusyId(null)
    }
  }

  const submitServiceRequest = async (event) => {
    event.preventDefault()
    setBusyId('service-request')
    setError('')
    try {
      const payload = { ...requestForm }
      if (!payload.service) {
        setError('Choose a service first.')
        return
      }
      if (payload.scheduled_for) {
        payload.scheduled_for = new Date(payload.scheduled_for).toISOString()
      } else {
        delete payload.scheduled_for
      }
      if (!payload.description) delete payload.description
      await bookingService.requestService(payload)
      setToast('Service booking request sent to the provider.')
      closeRequest()
      reload()
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Unable to send this service request.'))
    } finally {
      setBusyId(null)
    }
  }

  const submitReview = async (booking) => {
    const draft = reviewDrafts[booking.id] || {}
    setBusyId(`review-${booking.id}`)
    setError('')
    try {
      await bookingService.createReview({
        booking: booking.id,
        rating: Number(draft.rating || 5),
        review: draft.review || '',
      })
      setReviewDrafts((current) => ({ ...current, [booking.id]: { rating: 5, review: '' } }))
      setToast(`Your review of ${booking.worker_name || 'this worker'} was saved.`)
      reloadReviews()
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Unable to save this review.'))
    } finally {
      setBusyId(null)
    }
  }

  const visible = filter ? bookings.filter((booking) => booking.status === filter) : bookings
  const countFor = (status) => bookings.filter((booking) => booking.status === status).length
  const reviewedBookingIds = new Set(
    reviews.filter((review) => String(review.reviewer) === String(user?.id)).map((review) => review.booking),
  )
  const completedWithoutReview = bookings.filter(
    (booking) => booking.status === 'COMPLETED' && !reviewedBookingIds.has(booking.id),
  )

  return (
    <DashboardLayout
      role="employer"
      title="Service bookings"
      subtitle="Browse services, send requests and follow every booking to completion."
    >
      <Toast message={toast} onClose={() => setToast('')} />

      <PageHeader
        eyebrow="Work"
        title="Your bookings"
        description="Bookings are created from service listings or accepted hiring requests."
      />

      {error && (
        <div className="mb-5 flex items-center gap-3 rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <AlertCircle className="h-5 w-5 shrink-0" />
          {error}
        </div>
      )}

      {gateway?.test_mode && (
        <div className="mb-5 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            {gateway.message} Payment orders here are labelled TEST_MODE and never mark a real payment as paid.
          </span>
        </div>
      )}

      <div className="mb-6 flex flex-wrap gap-2" role="tablist" aria-label="Service booking sections">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            onClick={() => setTab(item.id)}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
              tab === item.id
                ? 'bg-navy-900 text-white shadow-soft'
                : 'border border-slate-200 bg-white text-slate-500 hover:border-teal-300 hover:text-teal-700'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingState label="Loading service bookings…" />
      ) : listError ? (
        <div className="card flex items-center gap-3 border-rose-100 bg-rose-50 p-5 text-sm text-rose-700">
          <AlertCircle className="h-5 w-5 shrink-0" />
          {listError}
        </div>
      ) : (
        <div className="space-y-6 animate-fade-up">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Total bookings" value={bookings.length} icon={CalendarCheck} tone="navy" />
            <StatCard label="Awaiting confirmation" value={countFor('PENDING')} icon={Clock3} tone="amber" />
            <StatCard label="In progress" value={countFor('IN_PROGRESS')} icon={CalendarDays} tone="violet" />
            <StatCard label="Completed" value={countFor('COMPLETED')} icon={CheckCircle2} tone="teal" />
          </div>

          {tab === 'bookings' && (
            <>
              <SectionCard
                title="Booking timeline"
                description="Track progress, cancel unfinished work and review completed bookings. The provider confirms and progresses each booking."
                action={
                  <div className="flex items-center gap-2">
                    <SelectField
                      name="booking-status"
                      options={STATUS_OPTIONS}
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
                    title={bookings.length === 0 ? 'No bookings yet' : 'No bookings match this status'}
                    description="Accept a hiring request or request a service to create a booking."
                  />
                ) : (
                  <div className="grid gap-3 lg:grid-cols-2">
                    {visible.map((booking) => (
                      <BookingCard
                        key={booking.id}
                        booking={booking}
                        role="employer"
                        busy={busyId === booking.id}
                        showPayments
                        onStatus={updateBooking}
                        onCancel={cancelBooking}
                        onPay={createPaymentOrder}
                      />
                    ))}
                  </div>
                )}
              </SectionCard>

              {completedWithoutReview.length > 0 && (
                <SectionCard
                  title="Leave a review"
                  description="Rate the worker only after a booking is completed."
                >
                  <div className="space-y-4">
                    {completedWithoutReview.map((booking) => {
                      const draft = reviewDrafts[booking.id] || { rating: 5, review: '' }
                      return (
                        <div key={booking.id} className="rounded-xl border border-slate-100 p-4">
                          <p className="text-sm font-bold text-navy-900">
                            {booking.title} · {booking.worker_name || 'Worker'}
                          </p>
                          <div className="mt-3 grid gap-3 sm:grid-cols-[160px_1fr_auto] sm:items-end">
                            <SelectField
                              name={`rating-${booking.id}`}
                              label="Rating"
                              options={[1, 2, 3, 4, 5].map((value) => ({ value, label: `${value} star${value === 1 ? '' : 's'}` }))}
                              value={String(draft.rating || 5)}
                              onChange={(event) =>
                                setReviewDrafts((current) => ({
                                  ...current,
                                  [booking.id]: { ...draft, rating: event.target.value },
                                }))
                              }
                            />
                            <InputField
                              name={`review-${booking.id}`}
                              label="Review"
                              placeholder="How did the work go?"
                              value={draft.review || ''}
                              onChange={(event) =>
                                setReviewDrafts((current) => ({
                                  ...current,
                                  [booking.id]: { ...draft, review: event.target.value },
                                }))
                              }
                            />
                            <Button
                              size="sm"
                              disabled={busyId === `review-${booking.id}`}
                              onClick={() => submitReview(booking)}
                            >
                              {busyId === `review-${booking.id}` ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Star className="h-3.5 w-3.5" />}
                              Submit
                            </Button>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </SectionCard>
              )}
            </>
          )}

          {tab === 'services' && (
            <>
              {requestForm.service && (
                <form onSubmit={submitServiceRequest} className="card p-5 sm:p-6 animate-fade-up">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="font-display text-lg font-bold text-navy-900">Request a booking</h2>
                      <p className="mt-1 text-xs text-slate-400">
                        {services.find((item) => String(item.id) === String(requestForm.service))?.title || 'Selected service'}
                      </p>
                    </div>
                    <button type="button" onClick={closeRequest} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100" aria-label="Close booking request">
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <SelectField
                      label="Service"
                      name="service"
                      required
                      options={services.map((item) => ({ value: item.id, label: `${item.title} — ${formatAmount(item.price, item.pricing_type)}` }))}
                      placeholder="Select a service"
                      value={requestForm.service}
                      onChange={(event) => setRequestForm((current) => ({ ...current, service: event.target.value }))}
                    />
                    <InputField
                      label="Scheduled for"
                      name="scheduled_for"
                      type="datetime-local"
                      value={requestForm.scheduled_for}
                      onChange={(event) => setRequestForm((current) => ({ ...current, scheduled_for: event.target.value }))}
                    />
                    <InputField label="City" name="city" value={requestForm.city} onChange={(event) => setRequestForm((current) => ({ ...current, city: event.target.value }))} placeholder="Bengaluru" />
                    <InputField label="Area" name="area" value={requestForm.area} onChange={(event) => setRequestForm((current) => ({ ...current, area: event.target.value }))} placeholder="Indiranagar" />
                    <InputField label="PIN code" name="pin_code" maxLength={6} value={requestForm.pin_code} onChange={(event) => setRequestForm((current) => ({ ...current, pin_code: event.target.value }))} placeholder="560038" />
                    <InputField
                      label="Notes"
                      name="description"
                      multiline
                      rows={2}
                      value={requestForm.description}
                      onChange={(event) => setRequestForm((current) => ({ ...current, description: event.target.value }))}
                      placeholder="Anything the provider should know"
                    />
                  </div>
                  <div className="mt-5 flex flex-wrap gap-2">
                    <Button type="submit" disabled={busyId === 'service-request'}>
                      {busyId === 'service-request' ? <Loader2 className="h-4 w-4 animate-spin" /> : <CalendarCheck className="h-4 w-4" />}
                      Send booking request
                    </Button>
                    <Button type="button" variant="ghost" onClick={closeRequest}>Cancel</Button>
                  </div>
                </form>
              )}

              <SectionCard
                title="Available services"
                description="Pick a provider and send a booking request."
                action={
                  <div className="flex items-center gap-2">
                    <InputField name="service-query" placeholder="Search" value={query} onChange={(event) => setQuery(event.target.value)} className="w-40" />
                    <SelectField
                      name="service-category"
                      options={categories.map((item) => ({ value: item.name, label: item.name }))}
                      placeholder="All categories"
                      value={category}
                      onChange={(event) => setCategory(event.target.value)}
                      className="w-44"
                    />
                    <button type="button" onClick={reloadServices} className="rounded-xl px-2 py-2 text-xs font-bold text-teal-700 hover:bg-teal-50">Refresh</button>
                  </div>
                }
              >
                {servicesLoading ? (
                  <LoadingState label="Loading services…" />
                ) : servicesError ? (
                  <div className="flex items-center gap-3 rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                    <AlertCircle className="h-5 w-5 shrink-0" />
                    {servicesError}
                  </div>
                ) : services.length === 0 ? (
                  <EmptyState title="No services found" description="Try another keyword or category." />
                ) : (
                  <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {services.map((service) => (
                      <ServiceCard
                        key={service.id}
                        service={service}
                        busy={busyId === 'service-request'}
                        onRequest={(item) => {
                          setRequestForm({ ...emptyRequest, service: String(item.id), city: item.city, area: item.area, pin_code: item.pin_code, description: item.description })
                          setError('')
                          window.scrollTo({ top: 0, behavior: 'smooth' })
                        }}
                      />
                    ))}
                  </div>
                )}
              </SectionCard>
            </>
          )}

          {tab === 'history' && (
            <SectionCard title="Booking history" description="Completed and cancelled bookings.">
              {history.length === 0 ? (
                <EmptyState title="No booking history yet" description="Finished or cancelled bookings will appear here." />
              ) : (
                <div className="space-y-3">
                  {history.map((booking) => (
                    <div key={booking.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 p-4">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-navy-900">
                          {booking.title || booking.service_title || 'Booking'}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {booking.worker_name || 'Worker'} · {formatDate(booking.scheduled_for)} · {formatRelative(booking.created_at)}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-sm font-bold text-navy-800">{formatAmount(booking.agreed_amount)}</span>
                        <StatusPill status={displayStatus(booking.status)} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </SectionCard>
          )}

          {tab === 'payments' && (
            <SectionCard
              title="Payment history"
              description="Payment references and transaction notes for your bookings."
            >
              {payments.length === 0 ? (
                <EmptyState title="No payment records yet" description="Create an order from a booking card to open a payment record." />
              ) : (
                <div className="space-y-3">
                  {payments.map((payment) => (
                    <div key={payment.id} className="rounded-xl border border-slate-100 p-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p className="text-sm font-bold text-navy-900">
                            {payment.booking_title || `Booking #${payment.booking}`}
                          </p>
                          <p className="text-[11px] text-slate-400">{payment.reference} · {payment.mode} MODE</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-navy-900">{formatAmount(payment.amount)}</span>
                          <StatusPill status={displayStatus(payment.status)} />
                        </div>
                      </div>
                      <div className="mt-3 space-y-1.5 border-t border-slate-100 pt-3">
                        {(payment.transactions || []).map((transaction) => (
                          <p key={transaction.id} className="flex flex-wrap justify-between gap-2 text-[11px] text-slate-500">
                            <span className="font-semibold text-navy-800">{transaction.event}</span>
                            <span>{transaction.note || displayStatus(transaction.status)} · {formatRelative(transaction.created_at)}</span>
                          </p>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </SectionCard>
          )}
        </div>
      )}
    </DashboardLayout>
  )
}
