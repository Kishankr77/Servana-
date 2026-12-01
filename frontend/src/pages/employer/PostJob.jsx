import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { BriefcaseBusiness, Loader2 } from 'lucide-react'

import DashboardLayout from '../../components/DashboardLayout'
import InputField from '../../components/InputField'
import SelectField from '../../components/SelectField'
import Button from '../../components/Button'
import { PageHeader, SectionCard } from '../../components/DashboardParts'
import { useAuth } from '../../context/AuthContext'
import { getApiErrorMessage, getApiFieldErrors, jobsService } from '../../services/api'

const categories = [
  'Labour / General Workers',
  'Skilled Workers',
  'Professional Services',
  'Volunteers',
]

const payUnits = ['Per hour', 'Per day', 'Per month']

const experienceOptions = ['0 - 1 year', '1 - 3 years', '3 - 5 years', '5 - 8 years', '8+ years']

const employmentTypes = [
  'Full Time',
  'Part Time',
  'Temporary',
  'Contract',
  'Daily Wage',
  'Freelance',
  'Volunteer',
]

const jobStatuses = ['OPEN', 'PAUSED']

/** Accept values saved before the employment-type list was standardised. */
function normalizeEmploymentType(value) {
  const legacy = {
    'Full-time': 'Full Time',
    'Part-time': 'Part Time',
    'Daily wage': 'Daily Wage',
  }
  return legacy[value] || value
}

export default function PostJob() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const profile = user?.profile || {}
  const [form, setForm] = useState({
    title: '',
    description: '',
    category: profile.category || 'Skilled Workers',
    skills: '',
    city: profile.city || '',
    state: profile.state || '',
    area: profile.area || '',
    pin_code: profile.pin_code || '',
    pay_amount: '',
    pay_unit: 'Per day',
    employment_type: 'Full Time',
    workers_required: '1',
    experience_required: '',
    start_date: '',
    working_hours: '',
    additional_instructions: '',
    status: 'OPEN',
  })
  const [errors, setErrors] = useState({})
  const [apiError, setApiError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const update = (event) => {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
    setErrors((current) => ({ ...current, [name]: undefined }))
    setApiError('')
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const nextErrors = {}
    if (!form.title.trim()) nextErrors.title = 'Enter a job title.'
    if (!form.description.trim()) nextErrors.description = 'Describe the work.'
    if (!form.skills.trim()) nextErrors.skills = 'Add the skills needed.'
    if (!form.city.trim()) nextErrors.city = 'Enter a city.'
    if (!/^\d{6}$/.test(form.pin_code)) nextErrors.pin_code = 'Enter a valid 6-digit PIN code.'
    if (form.pay_amount && Number(form.pay_amount) <= 0) {
      nextErrors.pay_amount = 'Enter an amount greater than zero.'
    }
    if (form.workers_required && Number(form.workers_required) < 1) {
      nextErrors.workers_required = 'Enter at least one worker.'
    }
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) return

    setSubmitting(true)
    setApiError('')
    try {
      await jobsService.create({
        ...form,
        employment_type: normalizeEmploymentType(form.employment_type),
        pay_amount: form.pay_amount || null,
        workers_required: form.workers_required || null,
      })
      navigate('/employer/jobs', { state: { created: true } })
    } catch (error) {
      setApiError(getApiErrorMessage(error, 'Unable to publish this job.'))
      setErrors(getApiFieldErrors(error))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <DashboardLayout
      role="employer"
      title="Post a job"
      subtitle="Publish a local opportunity for verified workers."
    >
      <PageHeader
        eyebrow="Hiring"
        title="Create a job post"
        description="Add the details workers need to decide whether the role fits them."
      />

      <form onSubmit={handleSubmit} noValidate>
        <SectionCard
          title="Role details"
          description="Keep the title and description specific to the work you need done."
        >
          <div className="grid gap-5 md:grid-cols-2">
            <InputField
              label="Job title"
              name="title"
              value={form.title}
              onChange={update}
              placeholder="e.g. Electrician for apartment wiring"
              icon={BriefcaseBusiness}
              error={errors.title}
              required
            />
            <SelectField
              label="Category"
              name="category"
              options={categories}
              value={form.category}
              onChange={update}
              error={errors.category}
              required
            />
            <div className="md:col-span-2">
              <InputField
                label="Description"
                name="description"
                multiline
                rows={4}
                value={form.description}
                onChange={update}
                placeholder="Explain the work, timing and expectations…"
                error={errors.description}
                required
              />
            </div>
            <div className="md:col-span-2">
              <InputField
                label="Skills required"
                name="skills"
                value={form.skills}
                onChange={update}
                placeholder="e.g. Wiring, Appliance repair, Fans"
                hint="Separate multiple skills with commas."
                error={errors.skills}
                required
              />
            </div>
            <InputField
              label="Workers required"
              name="workers_required"
              type="number"
              min="1"
              value={form.workers_required}
              onChange={update}
              error={errors.workers_required}
            />
            <SelectField
              label="Experience required"
              name="experience_required"
              options={experienceOptions}
              placeholder="Any experience"
              value={form.experience_required}
              onChange={update}
              error={errors.experience_required}
            />
            <InputField
              label="Start date"
              name="start_date"
              type="date"
              value={form.start_date}
              onChange={update}
              error={errors.start_date}
            />
            <InputField
              label="Working hours"
              name="working_hours"
              value={form.working_hours}
              onChange={update}
              placeholder="e.g. 9 am – 5 pm, Mon–Sat"
              error={errors.working_hours}
            />
            <div className="md:col-span-2">
              <InputField
                label="Additional instructions"
                name="additional_instructions"
                multiline
                rows={3}
                value={form.additional_instructions}
                onChange={update}
                placeholder="Anything else workers should know before they apply…"
                error={errors.additional_instructions}
              />
            </div>
          </div>
        </SectionCard>

        <SectionCard
          className="mt-6"
          title="Pay and work type"
          description="Transparent pay details help you receive better applications."
        >
          <div className="grid gap-5 md:grid-cols-3">
            <InputField
              label="Pay amount"
              name="pay_amount"
              type="number"
              min="0"
              value={form.pay_amount}
              onChange={update}
              placeholder="700"
              error={errors.pay_amount}
            />
            <SelectField
              label="Pay basis"
              name="pay_unit"
              options={payUnits}
              value={form.pay_unit}
              onChange={update}
              error={errors.pay_unit}
            />
            <SelectField
              label="Employment type"
              name="employment_type"
              options={employmentTypes}
              value={form.employment_type}
              onChange={update}
              error={errors.employment_type}
            />
            <SelectField
              label="Post status"
              name="status"
              options={jobStatuses}
              value={form.status}
              onChange={update}
              hint="Pause a post to stop new applications."
              error={errors.status}
            />
          </div>
        </SectionCard>

        <SectionCard
          className="mt-6"
          title="Work location"
          description="Local posts get more relevant applications."
        >
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <InputField
              label="City"
              name="city"
              value={form.city}
              onChange={update}
              error={errors.city}
              required
            />
            <InputField label="State" name="state" value={form.state} onChange={update} />
            <InputField label="Area" name="area" value={form.area} onChange={update} />
            <InputField
              label="PIN code"
              name="pin_code"
              value={form.pin_code}
              onChange={update}
              error={errors.pin_code}
              required
            />
          </div>
        </SectionCard>

        {apiError && (
          <div className="mt-5 rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {apiError}
          </div>
        )}

        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <Button variant="outline" type="button" onClick={() => navigate('/employer/dashboard')}>
            Cancel
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Publish job
          </Button>
        </div>
      </form>
    </DashboardLayout>
  )
}
