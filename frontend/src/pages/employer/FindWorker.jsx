import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ChevronLeft, ChevronRight, RotateCcw, SlidersHorizontal, X } from 'lucide-react'

import DashboardLayout from '../../components/DashboardLayout'
import SearchBar from '../../components/SearchBar'
import SelectField from '../../components/SelectField'
import WorkerCard from '../../components/WorkerCard'
import Toast from '../../components/Toast'
import Button from '../../components/Button'
import { LoadingState, EmptyState } from '../../components/StateViews'
import ProfileAvatar from '../../components/ProfileAvatar'
import {
  hiringService,
  getApiErrorMessage,
  workerService,
} from '../../services/api'
import { splitSkills } from '../../utils/format'

const initialFilters = {
  skill: '',
  location: '',
  pincode: '',
  category: '',
  availability: '',
  experience: '',
}

const categories = [
  'Labour / General Workers',
  'Skilled Workers',
  'Professional Services',
  'Volunteers',
]

const availabilityOptions = [
  'Available now',
  'Within a week',
  'Weekends only',
  'Evenings only',
  'Flexible',
]

const experienceOptions = ['0 - 1 year', '1 - 3 years', '3 - 5 years', '5 - 8 years', '8+ years']

function toCardWorker(worker) {
  return {
    ...worker,
    name: worker.full_name,
    location: [worker.area, worker.city].filter(Boolean).join(', ') || 'Location not set',
    skills: splitSkills(worker.skills),
    rating: Number(worker.rating) > 0 ? Number(worker.rating).toFixed(1) : 'New',
    completed: worker.completed_jobs || 0,
    verification_status: worker.verification_status || 'Not verified',
    verified: worker.verification_status === 'Verified',
    rate: worker.expected_salary ? Number(worker.expected_salary) : 'Negotiable',
    rateUnit: worker.wage_type?.replace('Per ', '') || 'day',
    availability: worker.availability || 'Availability not set',
    tone: 'teal',
  }
}

export default function FindWorker() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [filters, setFilters] = useState(() => ({
    ...initialFilters,
    skill: searchParams.get('skill') || '',
    location: searchParams.get('location') || '',
    pincode: searchParams.get('pin') || '',
    category: searchParams.get('category') || '',
  }))
  const [results, setResults] = useState([])
  const [page, setPage] = useState(1)
  const [pageMeta, setPageMeta] = useState({ count: 0, next: null, previous: null })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [toast, setToast] = useState('')
  const [selected, setSelected] = useState(null)
  const [inviteMessage, setInviteMessage] = useState('')
  const [sending, setSending] = useState(false)

  const urlSkill = searchParams.get('skill') || ''
  const urlLocation = searchParams.get('location') || ''
  const urlPincode = searchParams.get('pin') || ''

  useEffect(() => {
    setPage(1)
    setFilters((current) => {
      if (
        current.skill === urlSkill &&
        current.location === urlLocation &&
        current.pincode === urlPincode
      ) {
        return current
      }
      return { ...current, skill: urlSkill, location: urlLocation, pincode: urlPincode }
    })
  }, [urlSkill, urlLocation, urlPincode])

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    const params = {}
    Object.entries(filters).forEach(([key, value]) => {
      if (value) params[key === 'pincode' ? 'pin' : key] = value
    })
    workerService
      .listPage({ ...params, page })
      .then((data) => {
        if (!active) return
        setPageMeta({
          count: data?.count || 0,
          next: data?.next || null,
          previous: data?.previous || null,
        })
        setResults(data?.results || [])
      })
      .catch((requestError) => {
        if (active) setError(getApiErrorMessage(requestError, 'Unable to load workers.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [filters, page])

  const updateFilter = (event) => {
    const { name, value } = event.target
    setFilters((current) => ({ ...current, [name]: value }))
    setPage(1)
  }

  const resetFilters = () => {
    setFilters(initialFilters)
    setPage(1)
    setSearchParams({})
  }

  const sendInvite = async (worker) => {
    setSending(true)
    setError('')
    try {
      const jobId = searchParams.get('job')
      const note = inviteMessage.trim() || `Hello ${worker.full_name}, we would like to work with you.`
      await hiringService.send({
        worker: worker.id,
        ...(jobId ? { job: jobId } : {}),
        work_title: worker.profession
          ? `${worker.profession} work`
          : 'Direct work invitation',
        work_description: note,
        message: note,
        salary: worker.expected_salary || undefined,
        payment_type: worker.wage_type || 'Per day',
        city: worker.city || '',
        state: worker.state || '',
        area: worker.area || '',
        pin_code: worker.pin_code || '',
      })
      setToast(`Hiring request sent to ${worker.full_name}.`)
      setSelected(null)
      setInviteMessage('')
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Unable to send the hiring request.'))
    } finally {
      setSending(false)
    }
  }

  const hasFilters = Object.values(filters).some(Boolean)

  return (
    <DashboardLayout
      role="employer"
      title="Find workers"
      subtitle="Search registered workers by skill, area and availability."
    >
      <Toast message={toast} onClose={() => setToast('')} />

      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-navy-900">
            Browse local workers
          </h2>
          <p className="muted mt-1">Results come directly from the Servana worker directory.</p>
        </div>
        {hasFilters && (
          <Button variant="ghost" size="sm" onClick={resetFilters}>
            <RotateCcw className="h-4 w-4" /> Reset all
          </Button>
        )}
      </div>

      {error && (
        <div className="mb-5 rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <section className="card p-4 sm:p-5">
        <SearchBar
          compact
          initialValues={{ skill: filters.skill, location: filters.location, pincode: filters.pincode }}
          onSearch={({ skill, location, pincode }) => {
            setFilters((current) => ({ ...current, skill, location, pincode }))
            setPage(1)
          }}
        />
        <div className="mt-4 grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2 lg:grid-cols-3">
          <SelectField
            label="Category"
            name="category"
            options={categories}
            placeholder="All categories"
            value={filters.category}
            onChange={updateFilter}
          />
          <SelectField
            label="Availability"
            name="availability"
            options={availabilityOptions}
            placeholder="Any availability"
            value={filters.availability}
            onChange={updateFilter}
          />
          <SelectField
            label="Experience"
            name="experience"
            options={experienceOptions}
            placeholder="Any experience"
            value={filters.experience}
            onChange={updateFilter}
          />
        </div>
      </section>

      <div className="mb-4 mt-7 flex flex-wrap items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-sm text-slate-500">
          <SlidersHorizontal className="h-4 w-4 text-teal-600" />
          {loading
            ? 'Refreshing results…'
            : `${pageMeta.count} worker${pageMeta.count === 1 ? '' : 's'} found`}
        </p>
        <span className="pill bg-teal-50 text-teal-700">Live directory</span>
      </div>

      {loading ? (
        <LoadingState label="Finding nearby workers…" />
      ) : results.length === 0 ? (
        <EmptyState
          title="No workers match those filters"
          description="Try a broader skill, a different area or clear the filters to see all workers."
          actionLabel="Clear filters"
          onAction={resetFilters}
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {results.map((worker) => {
            const cardWorker = toCardWorker(worker)
            return (
              <WorkerCard
                key={worker.id}
                worker={cardWorker}
                onView={setSelected}
                onInvite={(item) => {
                  setSelected(item)
                  setInviteMessage('')
                }}
              />
            )
          })}
        </div>
      )}

      {!loading && pageMeta.count > 0 && (
        <div className="mt-7 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-4">
          <p className="text-sm text-slate-500">
            Page <span className="font-semibold text-navy-900">{page}</span> of{' '}
            <span className="font-semibold text-navy-900">
              {Math.max(1, Math.ceil(pageMeta.count / 12))}
            </span>{' '}
            · {pageMeta.count} workers
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={!pageMeta.previous}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
            >
              <ChevronLeft className="h-4 w-4" /> Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={!pageMeta.next}
              onClick={() => setPage((current) => current + 1)}
            >
              Next <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {selected && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-navy-950/60 p-4 backdrop-blur-sm">
          <div className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-6 shadow-lift sm:p-8">
            <button
              type="button"
              onClick={() => setSelected(null)}
              aria-label="Close profile preview"
              className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-500 hover:bg-slate-200"
            >
              <X className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-4">
              <ProfileAvatar name={selected.name} src={selected.profile_picture} tone="teal" size="lg" />
              <div className="min-w-0">
                <h3 className="font-display text-xl font-bold text-navy-900">{selected.name}</h3>
                <p className="mt-1 text-sm text-slate-500">{selected.profession}</p>
                <p className="mt-1 text-xs text-slate-400">{selected.location}</p>
              </div>
            </div>
            <div className="mt-6 rounded-2xl bg-cloud p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">About this profile</p>
              <p className="mt-3 text-sm leading-6 text-slate-600">
                {selected.bio || 'This worker has not added a short introduction yet.'}
              </p>
            </div>
            <div className="mt-5 grid grid-cols-3 gap-3 text-center">
              <div className="rounded-xl border border-slate-200 p-3">
                <p className="font-display text-sm font-bold text-navy-900">
                  {selected.experience || '—'}
                </p>
                <p className="text-[11px] text-slate-400">Experience</p>
              </div>
              <div className="rounded-xl border border-slate-200 p-3">
                <p className="font-display text-sm font-bold text-navy-900">
                  {selected.expected_salary ? `₹${selected.expected_salary}` : '—'}
                </p>
                <p className="text-[11px] text-slate-400">Expected pay</p>
              </div>
              <div className="rounded-xl border border-slate-200 p-3">
                <p className="font-display text-sm font-bold text-navy-900">
                  {selected.availability || '—'}
                </p>
                <p className="text-[11px] text-slate-400">Availability</p>
              </div>
            </div>
            <div className="mt-5 flex flex-wrap gap-2">
              {selected.skills.map((skill) => (
                <span key={skill} className="pill bg-teal-50 text-teal-700">
                  {skill}
                </span>
              ))}
            </div>
            <div className="mt-6">
              <label className="field-label" htmlFor="invite-message">
                Message to {selected.name.split(' ')[0]}
              </label>
              <textarea
                id="invite-message"
                rows={3}
                value={inviteMessage}
                onChange={(event) => setInviteMessage(event.target.value)}
                placeholder="Tell the worker about the role and your timing…"
                className="field-control resize-none leading-6"
              />
            </div>
            <Button
              fullWidth
              className="mt-4"
              disabled={sending}
              onClick={() => sendInvite(selected)}
            >
              {sending ? 'Sending request…' : `Send hiring request to ${selected.name.split(' ')[0]}`}
            </Button>
          </div>
        </div>
      )}
    </DashboardLayout>
  )
}
