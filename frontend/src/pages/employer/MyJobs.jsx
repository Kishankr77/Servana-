import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  CalendarDays,
  ClipboardList,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  Trash2,
  Users,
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
import { formatAmount, formatDate, splitSkills } from '../../utils/format'

const statusOptions = ['OPEN', 'PAUSED', 'CLOSED', 'COMPLETED']

function nextStatuses(status) {
  if (status === 'OPEN') return ['PAUSED', 'CLOSED']
  if (status === 'PAUSED') return ['OPEN', 'CLOSED']
  if (status === 'CLOSED') return ['OPEN']
  return []
}

export default function MyJobs() {
  const [filter, setFilter] = useState('')
  const [toast, setToast] = useState('')
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState(null)
  const [editing, setEditing] = useState(null)
  const [editForm, setEditForm] = useState({ title: '', pay_amount: '', description: '' })

  const {
    items: jobs,
    setItems,
    loading,
    error: listError,
    reload,
  } = useApiList(
    () => jobsService.list({ status: filter || undefined }),
    [filter],
    'Unable to load your job posts.',
  )

  const changeStatus = async (job, status) => {
    setBusyId(job.id)
    setError('')
    try {
      const updated = await jobsService.setStatus(job.id, status)
      setItems((current) =>
        current.map((item) =>
          item.id === job.id ? { ...item, status: updated?.status || status } : item,
        ),
      )
      setToast(`“${job.title}” is now ${status.toLowerCase()}.`)
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Unable to change this job status.'))
    } finally {
      setBusyId(null)
    }
  }

  const removeJob = async (job) => {
    if (!window.confirm(`Delete “${job.title}”? This cannot be undone.`)) return
    setBusyId(job.id)
    setError('')
    try {
      await jobsService.remove(job.id)
      setItems((current) => current.filter((item) => item.id !== job.id))
      setToast(`Deleted “${job.title}”.`)
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Unable to delete this job.'))
    } finally {
      setBusyId(null)
    }
  }

  const openEdit = (job) => {
    setEditing(job)
    setEditForm({
      title: job.title || '',
      pay_amount: job.pay_amount ?? '',
      description: job.description || '',
    })
    setError('')
  }

  const saveEdit = async (event) => {
    event.preventDefault()
    if (!editing) return
    setBusyId(editing.id)
    setError('')
    try {
      const updated = await jobsService.update(editing.id, {
        title: editForm.title.trim(),
        pay_amount: editForm.pay_amount === '' ? null : Number(editForm.pay_amount),
        description: editForm.description.trim(),
      })
      setItems((current) => current.map((item) => (item.id === editing.id ? { ...item, ...updated } : item)))
      setToast('Job details updated.')
      setEditing(null)
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Unable to update this job.'))
    } finally {
      setBusyId(null)
    }
  }

  const activeCount = jobs.filter((job) => job.status === 'OPEN').length
  const applicantCount = jobs.reduce((total, job) => total + (job.applicant_count || 0), 0)

  return (
    <DashboardLayout
      role="employer"
      title="My job posts"
      subtitle="Track performance and update the status of every opportunity you publish."
    >
      <Toast message={toast} onClose={() => setToast('')} />

      <PageHeader
        eyebrow="Hiring"
        title="Manage your opportunities"
        description="Review applicants, pause a post or close it once the role is filled."
        actions={
          <Button as={Link} to="/employer/post-job">
            <Plus className="h-4 w-4" /> Post a job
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
        <LoadingState label="Loading your job posts…" />
      ) : listError ? (
        <div className="card flex items-center gap-3 border-rose-100 bg-rose-50 p-5 text-sm text-rose-700">
          <AlertCircle className="h-5 w-5 shrink-0" />
          {listError}
        </div>
      ) : (
        <div className="space-y-6 animate-fade-up">
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard label="Total posts" value={jobs.length} icon={ClipboardList} tone="navy" />
            <StatCard label="Open posts" value={activeCount} change="Accepting applications" icon={Plus} tone="teal" />
            <StatCard label="Applications" value={applicantCount} icon={Users} tone="violet" />
          </div>

          <SectionCard
            title="All job posts"
            description="Live data from your published opportunities."
            action={
              <div className="flex items-center gap-2">
                <SelectField
                  name="status-filter"
                  options={statusOptions}
                  placeholder="All statuses"
                  value={filter}
                  onChange={(event) => setFilter(event.target.value)}
                  className="w-40"
                />
                <Button variant="ghost" size="sm" onClick={reload}>
                  Refresh
                </Button>
              </div>
            }
          >
            <DataTable
              headers={['Job', 'Location', 'Pay', 'Applicants', 'Status', 'Actions']}
              empty="No job posts yet. Publish your first opportunity to get started."
            >
              {jobs.map((job) => (
                <TableRow key={job.id}>
                  <TableCell className="min-w-[220px] font-semibold text-navy-800">
                    <span className="block truncate">{job.title}</span>
                    <span className="mt-1 flex flex-wrap gap-1.5">
                      {splitSkills(job.skills)
                        .slice(0, 2)
                        .map((skill) => (
                          <span key={skill} className="pill bg-slate-100 text-slate-500">
                            {skill}
                          </span>
                        ))}
                    </span>
                    <span className="mt-1 flex items-center gap-1 text-[11px] font-normal text-slate-400">
                      <CalendarDays className="h-3 w-3" /> {formatDate(job.created_at)}
                    </span>
                  </TableCell>
                  <TableCell>
                    <span className="flex items-center gap-1 whitespace-nowrap">
                      <MapPin className="h-3.5 w-3.5 text-teal-600" />
                      {[job.area, job.city].filter(Boolean).join(', ') || '—'}
                    </span>
                  </TableCell>
                  <TableCell className="whitespace-nowrap font-semibold text-navy-800">
                    {formatAmount(job.pay_amount, job.pay_unit)}
                  </TableCell>
                  <TableCell>{job.applicant_count ?? 0}</TableCell>
                  <TableCell>
                    <StatusPill status={job.status} />
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {nextStatuses(job.status).map((status) => (
                        <button
                          key={status}
                          type="button"
                          disabled={busyId === job.id}
                          onClick={() => changeStatus(job, status)}
                          className="rounded-lg bg-teal-50 px-2.5 py-1.5 text-[11px] font-bold text-teal-700 transition hover:bg-teal-100 disabled:opacity-50"
                        >
                          {status === 'OPEN' ? 'Reopen' : status.charAt(0) + status.slice(1).toLowerCase()}
                        </button>
                      ))}
                      <button
                        type="button"
                        aria-label={`Edit ${job.title}`}
                        onClick={() => openEdit(job)}
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-navy-800"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${job.title}`}
                        disabled={busyId === job.id}
                        onClick={() => removeJob(job)}
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </DataTable>
          </SectionCard>
        </div>
      )}

      {editing && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-navy-950/60 p-4 backdrop-blur-sm">
          <form
            onSubmit={saveEdit}
            className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-6 shadow-lift sm:p-8"
          >
            <button
              type="button"
              onClick={() => setEditing(null)}
              aria-label="Close editor"
              className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-500 hover:bg-slate-200"
            >
              <X className="h-4 w-4" />
            </button>
            <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700">Inline edit</p>
            <h3 className="mt-1 font-display text-xl font-bold text-navy-900">Update job details</h3>
            <div className="mt-6 space-y-4">
              <InputField
                label="Job title"
                name="edit_title"
                value={editForm.title}
                onChange={(event) => setEditForm((current) => ({ ...current, title: event.target.value }))}
                required
              />
              <InputField
                label="Pay amount"
                name="edit_pay"
                type="number"
                min="0"
                value={editForm.pay_amount}
                onChange={(event) => setEditForm((current) => ({ ...current, pay_amount: event.target.value }))}
              />
              <InputField
                label="Description"
                name="edit_description"
                multiline
                rows={4}
                value={editForm.description}
                onChange={(event) =>
                  setEditForm((current) => ({ ...current, description: event.target.value }))
                }
              />
            </div>
            <Button type="submit" fullWidth className="mt-6" disabled={busyId === editing.id}>
              {busyId === editing.id ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Save changes
            </Button>
          </form>
        </div>
      )}
    </DashboardLayout>
  )
}
