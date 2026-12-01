import { useEffect, useState } from 'react'
import {
  AlertCircle,
  BadgeCheck,
  BriefcaseBusiness,
  CheckCircle2,
  Loader2,
  Star,
} from 'lucide-react'

import DashboardLayout from '../../components/DashboardLayout'
import Button from '../../components/Button'
import InputField from '../../components/InputField'
import SelectField from '../../components/SelectField'
import Toast from '../../components/Toast'
import {
  PageHeader,
  SectionCard,
  StatCard,
} from '../../components/DashboardParts'
import { EmptyState, LoadingState } from '../../components/StateViews'
import { useAuth } from '../../context/AuthContext'
import useApiList from '../../hooks/useApiList'
import {
  bookingService,
  dashboardService,
  getApiErrorMessage,
} from '../../services/api'
import { formatDate, formatRelative } from '../../utils/format'

function ReviewCard({ review, label }) {
  const rating = Number(review.rating) || 0
  return (
    <article className="rounded-xl border border-slate-100 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-bold text-navy-900">{label}</p>
          <p className="mt-0.5 text-[11px] text-slate-400">
            {review.booking_title || 'Booking'} · {formatDate(review.created_at)}
          </p>
        </div>
        <span className="pill bg-amber-50 text-amber-700">
          <Star className="h-3 w-3 fill-current" />
          {rating}/5
        </span>
      </div>
      {review.review && <p className="muted mt-2 text-[13px] leading-6">{review.review}</p>}
      <p className="mt-2 text-[11px] text-slate-400">{formatRelative(review.created_at)}</p>
    </article>
  )
}

export default function Reviews() {
  const { user } = useAuth()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [toast, setToast] = useState('')
  const [busyId, setBusyId] = useState(null)
  const [drafts, setDrafts] = useState({})

  useEffect(() => {
    let active = true
    dashboardService
      .employee()
      .then((payload) => {
        if (active) setData(payload)
      })
      .catch((requestError) => {
        if (active) setError(getApiErrorMessage(requestError, 'Unable to load your ratings.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const {
    items: reviews,
    reload: reloadReviews,
  } = useApiList(() => bookingService.reviews(), [], 'Unable to load reviews.')

  const { items: completed } = useApiList(
    () => bookingService.list({ status: 'COMPLETED' }),
    [],
    'Unable to load completed bookings.',
  )

  const myReviews = reviews.filter((review) => String(review.reviewer) === String(user?.id))
  const reviewsAboutMe = reviews.filter((review) => String(review.reviewed_user) === String(user?.id))
  const reviewedBookingIds = new Set(myReviews.map((review) => review.booking))
  const eligible = completed.filter((booking) => !reviewedBookingIds.has(booking.id))

  const submitReview = async (booking) => {
    const draft = drafts[booking.id] || {}
    setBusyId(booking.id)
    setError('')
    try {
      await bookingService.createReview({
        booking: booking.id,
        rating: Number(draft.rating || 5),
        review: draft.review || '',
      })
      setDrafts((current) => ({ ...current, [booking.id]: { rating: 5, review: '' } }))
      setToast('Your review was saved.')
      reloadReviews()
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Unable to save this review.'))
    } finally {
      setBusyId(null)
    }
  }

  const profile = data?.user?.profile || data?.profile || user?.profile || {}
  const stats = data?.stats || {}
  const rating = profile.rating ?? data?.rating ?? data?.worker?.rating ?? stats.rating
  const completedCount =
    profile.completed_jobs ??
    data?.completed_jobs ??
    data?.worker?.completed_jobs ??
    stats.completed_work ??
    stats.completed_jobs
  const ratingNumber = Number(rating)
  const ratingLabel = Number.isFinite(ratingNumber) && ratingNumber > 0 ? ratingNumber.toFixed(1) : '—'
  const completedNumber = Number(completedCount) || 0

  return (
    <DashboardLayout
      role="worker"
      title="Reviews & ratings"
      subtitle="A truthful view of your reputation from completed work."
    >
      <Toast message={toast} onClose={() => setToast('')} />

      <PageHeader
        eyebrow="Reputation"
        title="Your ratings"
        description="Ratings come from your live dashboard; written reviews come from completed bookings."
      />

      {error && (
        <div className="mb-5 flex items-center gap-3 rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <AlertCircle className="h-5 w-5 shrink-0" />
          {error}
        </div>
      )}

      {loading ? (
        <LoadingState label="Loading your ratings…" />
      ) : (
        <div className="space-y-6 animate-fade-up">
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard label="Average rating" value={ratingLabel} icon={Star} tone="amber" />
            <StatCard label="Completed jobs" value={completedNumber} icon={CheckCircle2} tone="teal" />
            <StatCard label="Verified profile" value={user?.is_verified ? 'Yes' : 'No'} icon={BadgeCheck} tone="navy" />
          </div>

          <SectionCard
            title="Rate completed work"
            description="Employers and workers can rate each other only after a booking is completed."
          >
            {eligible.length === 0 ? (
              <EmptyState
                title="Nothing to review right now"
                description="Once a booking is completed, you can rate the other person here."
              />
            ) : (
              <div className="space-y-4">
                {eligible.map((booking) => {
                  const draft = drafts[booking.id] || { rating: 5, review: '' }
                  return (
                    <div key={booking.id} className="rounded-xl border border-slate-100 p-4">
                      <p className="text-sm font-bold text-navy-900">
                        {booking.title || booking.service_title || 'Booking'}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        With {booking.employer_name || booking.worker_name || 'your counterpart'} · {formatDate(booking.scheduled_for)}
                      </p>
                      <div className="mt-3 grid gap-3 sm:grid-cols-[150px_1fr_auto] sm:items-end">
                        <SelectField
                          name={`rating-${booking.id}`}
                          label="Rating"
                          options={[1, 2, 3, 4, 5].map((value) => ({ value, label: `${value} star${value === 1 ? '' : 's'}` }))}
                          value={String(draft.rating || 5)}
                          onChange={(event) =>
                            setDrafts((current) => ({
                              ...current,
                              [booking.id]: { ...draft, rating: event.target.value },
                            }))
                          }
                        />
                        <InputField
                          name={`review-${booking.id}`}
                          label="Review"
                          placeholder="Share what the work was like"
                          value={draft.review || ''}
                          onChange={(event) =>
                            setDrafts((current) => ({
                              ...current,
                              [booking.id]: { ...draft, review: event.target.value },
                            }))
                          }
                        />
                        <Button size="sm" disabled={busyId === booking.id} onClick={() => submitReview(booking)}>
                          {busyId === booking.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Star className="h-3.5 w-3.5" />}
                          Submit
                        </Button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </SectionCard>

          <div className="grid gap-6 xl:grid-cols-2">
            <SectionCard title="Reviews you wrote" description="Ratings you have left for employers.">
              {myReviews.length === 0 ? (
                <EmptyState title="No reviews written" description="Complete a booking to leave your first review." />
              ) : (
                <div className="space-y-3">
                  {myReviews.map((review) => (
                    <ReviewCard key={review.id} review={review} label={`For ${review.reviewed_user_name}`} />
                  ))}
                </div>
              )}
            </SectionCard>

            <SectionCard title="Reviews about you" description="What employers have said about your work.">
              {reviewsAboutMe.length === 0 ? (
                <EmptyState title="No reviews yet" description="Finish bookings to build your written reputation." />
              ) : (
                <div className="space-y-3">
                  {reviewsAboutMe.map((review) => (
                    <ReviewCard key={review.id} review={review} label={`From ${review.reviewer_name}`} />
                  ))}
                </div>
              )}
            </SectionCard>
          </div>

          <SectionCard title="How your rating works" description="The numbers above are read-only.">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-100 p-4">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                  <Star className="h-5 w-5" />
                </span>
                <p className="mt-3 text-sm font-bold text-navy-900">Average rating</p>
                <p className="muted mt-1 text-xs">
                  {ratingLabel === '—'
                    ? 'You do not have a rating yet. Complete work to build one.'
                    : `Your current average is ${ratingLabel} out of 5.`}
                </p>
              </div>
              <div className="rounded-xl border border-slate-100 p-4">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                  <BriefcaseBusiness className="h-5 w-5" />
                </span>
                <p className="mt-3 text-sm font-bold text-navy-900">Completed work</p>
                <p className="muted mt-1 text-xs">
                  {completedNumber === 0
                    ? 'Finish a booked job to start building your history.'
                    : `${completedNumber} job${completedNumber === 1 ? '' : 's'} completed so far.`}
                </p>
              </div>
            </div>
          </SectionCard>
        </div>
      )}
    </DashboardLayout>
  )
}
