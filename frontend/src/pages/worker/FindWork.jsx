import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ChevronLeft, ChevronRight, RotateCcw, SlidersHorizontal, X } from 'lucide-react'

import DashboardLayout from '../../components/DashboardLayout'
import SearchBar from '../../components/SearchBar'
import InputField from '../../components/InputField'
import SelectField from '../../components/SelectField'
import JobCard from '../../components/JobCard'
import Toast from '../../components/Toast'
import Button from '../../components/Button'
import { LoadingState, EmptyState } from '../../components/StateViews'
import { useAuth } from '../../context/AuthContext'
import {
  getApiErrorMessage,
  jobsService,
  savedJobsService,
} from '../../services/api'
import { formatAmount, formatRelative, splitSkills } from '../../utils/format'

const initialFilters = {
  skill: '',
  location: '',
  pincode: '',
  type: '',
  min_salary: '',
  max_salary: '',
  experience: '',
}

const jobTypes = [
  'Full Time',
  'Part Time',
  'Temporary',
  'Contract',
  'Daily Wage',
  'Freelance',
  'Volunteer',
]

const experienceOptions = ['0 - 1 year', '1 - 3 years', '3 - 5 years', '5 - 8 years', '8+ years']

function toCardJob(job) {
  return {
    ...job,
    urgent: false,
    type: job.employment_type || 'Opportunity',
    company: job.employer_name || 'Employer',
    verified: false,
    location: [job.area, job.city].filter(Boolean).join(', ') || 'Location not set',
    posted: formatRelative(job.created_at),
    description: job.description,
    skills: splitSkills(job.skills),
    pay: job.pay_amount ? Number(job.pay_amount) : 'Negotiable',
    payUnit: job.pay_unit || '',
    applicants: job.applicant_count || 0,
  }
}

export default function FindWork({ savedOnly = false }) {
  const [searchParams, setSearchParams] = useSearchParams()
  const { user } = useAuth()
  const isSavedView = savedOnly || searchParams.get('tab') === 'saved'
  const [filters, setFilters] = useState(() => ({
    ...initialFilters,
    skill: searchParams.get('skill') || '',
    location: searchParams.get('location') || '',
    pincode: searchParams.get('pin') || '',
    type: searchParams.get('type') || '',
    min_salary: searchParams.get('min_salary') || '',
    max_salary: searchParams.get('max_salary') || '',
    experience: searchParams.get('experience') || '',
  }))
  const [results, setResults] = useState([])
  const [page, setPage] = useState(1)
  const [pageMeta, setPageMeta] = useState({ count: 0, next: null, previous: null })
  const [savedIds, setSavedIds] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [toast, setToast] = useState('')
  const [applying, setApplying] = useState(null)
  const [coverNote, setCoverNote] = useState('')
  const [experience, setExperience] = useState('')
  const [resume, setResume] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const urlSkill = searchParams.get('skill') || ''
  const urlLocation = searchParams.get('location') || ''
  const urlPincode = searchParams.get('pin') || ''

  useEffect(() => {
    setPage(1)
    setFilters((current) => {
      if (current.skill === urlSkill && current.location === urlLocation && current.pincode === urlPincode) {
        return current
      }
      return { ...current, skill: urlSkill, location: urlLocation, pincode: urlPincode }
    })
  }, [urlSkill, urlLocation, urlPincode])

  const loadSavedIds = useCallback(() => {
    savedJobsService
      .list()
      .then((data) => setSavedIds((data || []).map((item) => item.job?.id)))
      .catch(() => setSavedIds([]))
  }, [])

  const loadResults = useCallback(() => {
    let active = true
    setLoading(true)
    setError('')
    const request = isSavedView
      ? savedJobsService.list().then((data) => {
          setPageMeta({ count: (data || []).length, next: null, previous: null })
          return (data || []).map((item) => ({ ...item.job, saved_id: item.id }))
        })
      : jobsService
          .listPage({
            skill: filters.skill || undefined,
            city: filters.location || undefined,
            pin: filters.pincode || undefined,
            employment_type: filters.type || undefined,
            min_salary: filters.min_salary || undefined,
            max_salary: filters.max_salary || undefined,
            experience: filters.experience || undefined,
            page,
          })
          .then((data) => {
            setPageMeta({
              count: data?.count || 0,
              next: data?.next || null,
              previous: data?.previous || null,
            })
            return data?.results || []
          })
    request
      .then((data) => {
        if (!active) return
        setResults(data || [])
        if (isSavedView) setSavedIds((data || []).map((item) => item.id))
      })
      .catch((requestError) => {
        if (active) setError(getApiErrorMessage(requestError, 'Unable to load opportunities.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [filters, isSavedView, page])

  useEffect(() => loadResults(), [loadResults])
  useEffect(() => {
    if (!isSavedView) loadSavedIds()
  }, [isSavedView, loadSavedIds])

  useEffect(() => {
    const jobId = searchParams.get('job')
    if (!jobId) return
    jobsService
      .detail(jobId)
      .then((job) => {
        setApplying(job)
        setCoverNote('')
        setExperience(user?.profile?.experience || '')
        setResume(null)
      })
      .catch(() => setError('That job is no longer available.'))
  }, [searchParams, user?.profile?.experience])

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

  const openApplication = (job) => {
    setApplying(job)
    setCoverNote('')
    setExperience(user?.profile?.experience || '')
    setResume(null)
  }

  const toggleSaved = async (job) => {
    setError('')
    try {
      if (savedIds.includes(job.id)) {
        const saved = results.find((item) => item.id === job.id && item.saved_id)
        if (saved?.saved_id) {
          await savedJobsService.remove(saved.saved_id)
          setSavedIds((current) => current.filter((id) => id !== job.id))
          setToast(`Removed “${job.title}” from saved jobs.`)
        }
      } else {
        await savedJobsService.add(job.id)
        setSavedIds((current) => [...current, job.id])
        setToast(`Saved “${job.title}”.`)
      }
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Unable to update your saved jobs.'))
    }
  }

  const submitApplication = async () => {
    if (!applying) return
    if (!experience) {
      setError('Select your experience level before applying.')
      return
    }
    setSubmitting(true)
    setError('')
    try {
      const isFormData = Boolean(resume)
      const payload = isFormData ? new FormData() : {}
      const setValue = (key, value) => {
        if (isFormData) payload.append(key, value)
        else payload[key] = value
      }
      setValue('job', applying.id)
      setValue('cover_message', coverNote.trim())
      setValue('experience', experience)
      if (isFormData) payload.append('resume', resume)
      await jobsService.apply(payload)
      setToast(`Application sent to “${applying.title}”.`)
      setApplying(null)
      setCoverNote('')
      setExperience('')
      setResume(null)
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Unable to submit your application.'))
    } finally {
      setSubmitting(false)
    }
  }

  const hasFilters = Object.values(filters).some(Boolean)

  return (
    <DashboardLayout
      role="worker"
      title={isSavedView ? 'Saved jobs' : 'Find work'}
      subtitle={isSavedView ? 'Opportunities you saved for later.' : 'Live local opportunities from employers.'}
    >
      <Toast message={toast} onClose={() => setToast('')} />

      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-navy-900">
            {isSavedView ? 'Your saved jobs' : 'Browse local opportunities'}
          </h2>
          <p className="muted mt-1">
            {isSavedView
              ? 'Open roles you want to revisit before applying.'
              : 'Search by skill, location or PIN code and apply in one step.'}
          </p>
        </div>
        {!isSavedView && hasFilters && (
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

      {!isSavedView && (
        <section className="card p-4 sm:p-5">
          <SearchBar
            compact
            initialValues={{ skill: filters.skill, location: filters.location, pincode: filters.pincode }}
            onSearch={({ skill, location, pincode }) => {
              setFilters((current) => ({ ...current, skill, location, pincode }))
              setPage(1)
            }}
          />
          <div className="mt-4 grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2 lg:grid-cols-4">
            <SelectField
              label="Employment type"
              name="type"
              options={jobTypes}
              placeholder="All types"
              value={filters.type}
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
            <InputField
              label="Min pay"
              name="min_salary"
              type="number"
              min="0"
              placeholder="Any"
              value={filters.min_salary}
              onChange={updateFilter}
            />
            <InputField
              label="Max pay"
              name="max_salary"
              type="number"
              min="0"
              placeholder="Any"
              value={filters.max_salary}
              onChange={updateFilter}
            />
          </div>
        </section>
      )}

      <div className="mb-4 mt-7 flex flex-wrap items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-sm text-slate-500">
          <SlidersHorizontal className="h-4 w-4 text-teal-600" />
          {loading
            ? 'Refreshing opportunities…'
            : `${isSavedView ? results.length : pageMeta.count} opportunit${(isSavedView ? results.length : pageMeta.count) === 1 ? 'y' : 'ies'} found`}
        </p>
        <span className="pill bg-teal-50 text-teal-700">Live jobs</span>
      </div>

      {loading ? (
        <LoadingState label="Finding local opportunities…" />
      ) : results.length === 0 ? (
        <EmptyState
          title={isSavedView ? 'No saved jobs yet' : 'No opportunities match those filters'}
          description={
            isSavedView
              ? 'Save a role from Find Work and it will appear here.'
              : 'Try another skill, a nearby PIN code or clear the filters.'
          }
          actionLabel={isSavedView ? 'Browse jobs' : 'Clear filters'}
          onAction={resetFilters}
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {results.map((job) => (
            <JobCard
              key={job.id}
              job={toCardJob(job)}
              saved={savedIds.includes(job.id)}
              onSave={toggleSaved}
              onApply={isSavedView ? toggleSaved : openApplication}
              applyLabel={isSavedView ? 'Remove saved' : 'Apply now'}
            />
          ))}
        </div>
      )}

      {!isSavedView && !loading && pageMeta.count > 0 && (
        <div className="mt-7 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-4">
          <p className="text-sm text-slate-500">
            Page <span className="font-semibold text-navy-900">{page}</span> of{' '}
            <span className="font-semibold text-navy-900">
              {Math.max(1, Math.ceil(pageMeta.count / 12))}
            </span>{' '}
            · {pageMeta.count} jobs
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

      {applying && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-navy-950/60 p-4 backdrop-blur-sm">
          <div className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-6 shadow-lift sm:p-8">
            <button
              type="button"
              onClick={() => setApplying(null)}
              aria-label="Close application"
              className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-500 hover:bg-slate-200"
            >
              <X className="h-4 w-4" />
            </button>
            <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
              Apply now
            </p>
            <h3 className="mt-1 font-display text-xl font-bold text-navy-900">{applying.title}</h3>
            <p className="mt-1 text-sm text-slate-500">{applying.employer_name}</p>
            <p className="mt-2 text-xs text-slate-400">
              {formatAmount(applying.pay_amount, applying.pay_unit)} · {applying.city}
            </p>
            <div className="mt-6 grid gap-4">
              <SelectField
                label="Your experience"
                name="application_experience"
                id="application-experience"
                options={experienceOptions}
                placeholder="Select experience"
                value={experience}
                onChange={(event) => setExperience(event.target.value)}
                required
              />
              <div>
                <label className="field-label" htmlFor="application-resume">
                  Resume <span className="font-normal text-slate-400">(optional)</span>
                </label>
                <input
                  id="application-resume"
                  type="file"
                  accept=".pdf,.doc,.docx"
                  onChange={(event) => setResume(event.target.files?.[0] || null)}
                  className="field-control text-xs"
                />
                {resume && <p className="mt-1.5 text-xs text-slate-400">Attached: {resume.name}</p>}
              </div>
              <div>
                <label className="field-label" htmlFor="cover-note">
                  Short note to the employer <span className="font-normal text-slate-400">(optional)</span>
                </label>
                <textarea
                  id="cover-note"
                  rows={4}
                  value={coverNote}
                  onChange={(event) => setCoverNote(event.target.value)}
                  placeholder="Why are you a good fit for this role?"
                  className="field-control resize-none leading-6"
                />
              </div>
            </div>
            {error && (
              <p className="mt-4 rounded-xl border border-rose-100 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                {error}
              </p>
            )}
            <Button fullWidth className="mt-5" disabled={submitting} onClick={submitApplication}>
              {submitting ? 'Sending application…' : 'Submit application'}
            </Button>
          </div>
        </div>
      )}
    </DashboardLayout>
  )
}
