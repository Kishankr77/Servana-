import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AlertCircle, Bookmark, Loader2 } from 'lucide-react'

import DashboardLayout from '../../components/DashboardLayout'
import Button from '../../components/Button'
import JobCard from '../../components/JobCard'
import Toast from '../../components/Toast'
import { PageHeader, SectionCard, StatCard } from '../../components/DashboardParts'
import { EmptyState, LoadingState } from '../../components/StateViews'
import useApiList from '../../hooks/useApiList'
import { getApiErrorMessage, savedJobsService } from '../../services/api'
import { formatAmount, formatDate, formatRelative, splitSkills } from '../../utils/format'

function toCardJob(saved) {
  const job = saved.job || {}
  return {
    ...job,
    saved_id: saved.id,
    urgent: false,
    type: job.employment_type || 'Opportunity',
    company: job.employer_name || 'Employer',
    verified: false,
    location: [job.area, job.city].filter(Boolean).join(', ') || 'Location not set',
    posted: formatRelative(job.created_at),
    description: job.description,
    skills: splitSkills(job.skills),
    pay: job.pay_amount ? formatAmount(job.pay_amount, job.pay_unit) : 'Negotiable',
    payUnit: '',
    applicants: job.applicant_count || 0,
  }
}

export default function SavedJobs() {
  const navigate = useNavigate()
  const [toast, setToast] = useState('')
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState(null)

  const {
    items: savedJobs,
    setItems,
    loading,
    error: listError,
  } = useApiList(() => savedJobsService.list(), [], 'Unable to load saved jobs.')

  const removeSaved = async (item) => {
    setBusyId(item.saved_id || item.id)
    setError('')
    try {
      await savedJobsService.remove(item.saved_id || item.id)
      setItems((current) => current.filter((saved) => saved.id !== (item.saved_id || item.id)))
      setToast(`Removed “${item.title}” from saved jobs.`)
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Unable to remove this saved job.'))
    } finally {
      setBusyId(null)
    }
  }

  const totalValue = savedJobs.reduce((total, saved) => {
    const amount = Number(saved.job?.pay_amount || saved.job_pay_amount || 0)
    return total + (Number.isFinite(amount) ? amount : 0)
  }, 0)

  return (
    <DashboardLayout
      role="worker"
      title="Saved jobs"
      subtitle="Keep track of opportunities you want to revisit before applying."
    >
      <Toast message={toast} onClose={() => setToast('')} />

      <PageHeader
        eyebrow="Shortlist"
        title="Jobs you saved"
        description="Saved roles stay here until you remove them or apply."
        actions={
          <Button as={Link} to="/worker/find-work" variant="outline">
            <Bookmark className="h-4 w-4" /> Find work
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
        <LoadingState label="Loading your saved jobs…" />
      ) : listError ? (
        <div className="card flex items-center gap-3 border-rose-100 bg-rose-50 p-5 text-sm text-rose-700">
          <AlertCircle className="h-5 w-5 shrink-0" />
          {listError}
        </div>
      ) : (
        <div className="space-y-6 animate-fade-up">
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard label="Saved jobs" value={savedJobs.length} icon={Bookmark} tone="teal" />
            <StatCard
              label="Oldest saved"
              value={savedJobs.length ? formatDate(savedJobs[savedJobs.length - 1]?.created_at) : '—'}
              icon={Loader2}
              tone="navy"
            />
            <StatCard
              label="Listed pay total"
              value={totalValue ? `₹${totalValue.toLocaleString('en-IN')}` : '—'}
              icon={Bookmark}
              tone="violet"
            />
          </div>

          <SectionCard
            title="Your shortlist"
            description="Click “Saved” on a card to remove it from this list."
          >
            {savedJobs.length === 0 ? (
              <EmptyState
                title="No saved jobs yet"
                description="Save a role from Find Work and it will appear here."
                actionLabel="Browse jobs"
                onAction={() => navigate('/worker/find-work')}
              />
            ) : (
              <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                {savedJobs.map((saved) => {
                  const cardJob = toCardJob(saved)
                  return (
                    <JobCard
                      key={saved.id}
                      job={cardJob}
                      saved
                      onSave={() => removeSaved(cardJob)}
                      onApply={() => navigate(`/worker/find-work?job=${cardJob.id}`)}
                      applyLabel="View job"
                    />
                  )
                })}
              </div>
            )}
          </SectionCard>
        </div>
      )}
    </DashboardLayout>
  )
}
