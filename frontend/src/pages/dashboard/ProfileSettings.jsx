import { useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertCircle,
  BadgeCheck,
  Camera,
  CheckCircle2,
  Loader2,
  Save,
} from 'lucide-react'

import DashboardLayout from '../../components/DashboardLayout'
import Button from '../../components/Button'
import InputField from '../../components/InputField'
import SelectField from '../../components/SelectField'
import Toast from '../../components/Toast'
import ProfileAvatar from '../../components/ProfileAvatar'
import {
  PageHeader,
  ProfileCompletion,
  SectionCard,
} from '../../components/DashboardParts'
import { LoadingState } from '../../components/StateViews'
import { useAuth } from '../../context/AuthContext'
import { indianStates } from '../../data/demoData'
import { getApiErrorMessage, getApiFieldErrors } from '../../services/api'

const categories = [
  'Labour / General Workers',
  'Skilled Workers',
  'Professional Services',
  'Volunteers',
]

const businessTypes = [
  'Sole proprietorship',
  'Small business',
  'Startup',
  'Enterprise',
  'NGO / Community organisation',
  'Other',
]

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
const wageTypes = ['Per hour', 'Per day', 'Per month']
const availabilityOptions = [
  'Available now',
  'Within a week',
  'Weekends only',
  'Evenings only',
  'Flexible',
]

// These backend fields explicitly allow blank/null values, so clearing the
// input must be sent to the API rather than silently skipped by FormData.
const clearableFields = new Set([
  'business_name',
  'business_type',
  'experience',
  'expected_salary',
  'wage_type',
  'employment_type',
  'bio',
  'availability',
  'trade_specialty',
  'service_specialisation',
  'certification',
  'cause_interest',
  'work_preference',
])

const groupOrder = [
  'Account details',
  'Work details',
  'Location',
  'Availability & preferences',
  'Profile completion',
]

function buildFields(role) {
  const common = [
    { name: 'full_name', label: 'Full name', group: 'Account details' },
    { name: 'phone', label: 'Phone number', group: 'Account details', aliases: ['mobile'] },
    { name: 'email', label: 'Email address', group: 'Account details', readOnly: true },
  ]

  const location = [
    { name: 'city', label: 'City', group: 'Location' },
    { name: 'state', label: 'State', type: 'select', options: indianStates, group: 'Location' },
    { name: 'area', label: 'Area / locality', group: 'Location' },
    {
      name: 'pin_code',
      label: 'PIN code',
      group: 'Location',
      aliases: ['pincode'],
      inputMode: 'numeric',
      maxLength: 6,
    },
  ]

  if (role === 'employer') {
    return [
      ...common,
      { name: 'business_name', label: 'Business name', group: 'Work details' },
      {
        name: 'business_type',
        label: 'Business type',
        type: 'select',
        options: businessTypes,
        group: 'Work details',
      },
      ...location,
    ]
  }

  return [
    ...common,
    {
      name: 'category',
      label: 'Worker category',
      type: 'select',
      options: categories,
      group: 'Work details',
    },
    { name: 'profession', label: 'Profession', group: 'Work details' },
    {
      name: 'skills',
      label: 'Skills',
      group: 'Work details',
      hint: 'Separate each skill with a comma.',
      className: 'sm:col-span-2',
    },
    {
      name: 'experience',
      label: 'Experience',
      type: 'select',
      options: experienceOptions,
      group: 'Work details',
    },
    {
      name: 'expected_salary',
      label: 'Expected pay',
      type: 'number',
      group: 'Work details',
    },
    {
      name: 'wage_type',
      label: 'Pay basis',
      type: 'select',
      options: wageTypes,
      group: 'Work details',
    },
    {
      name: 'employment_type',
      label: 'Employment type',
      type: 'select',
      options: employmentTypes,
      group: 'Work details',
    },
    {
      name: 'trade_specialty',
      label: 'Trade speciality',
      group: 'Work details',
    },
    {
      name: 'service_specialisation',
      label: 'Service specialisation',
      group: 'Work details',
    },
    { name: 'certification', label: 'Certification', group: 'Work details' },
    { name: 'cause_interest', label: 'Cause interest', group: 'Work details' },
    { name: 'work_preference', label: 'Work preference', group: 'Work details' },
    ...location,
    {
      name: 'availability',
      label: 'Availability',
      type: 'select',
      options: availabilityOptions,
      group: 'Availability & preferences',
      className: 'sm:col-span-2',
    },
    {
      name: 'bio',
      label: 'Short bio',
      type: 'textarea',
      rows: 4,
      group: 'Availability & preferences',
      className: 'sm:col-span-2',
    },
  ]
}

function initialValue(user, name) {
  const profile = user?.profile || {}
  if (name === 'pin_code') return profile.pin_code ?? profile.pincode ?? ''
  if (name === 'phone') return user?.phone ?? profile.phone ?? ''
  if (name === 'full_name') return user?.full_name ?? ''
  if (name === 'email') return user?.email ?? ''
  return profile[name] ?? user?.[name] ?? ''
}

export default function ProfileSettings({ role = 'worker', focus }) {
  const { user, loading: authLoading, updateProfile } = useAuth()
  const [form, setForm] = useState({})
  const [errors, setErrors] = useState({})
  const [error, setError] = useState('')
  const [toast, setToast] = useState('')
  const [saving, setSaving] = useState(false)
  const [dirty, setDirty] = useState(false)
  const [picture, setPicture] = useState(null)
  const [preview, setPreview] = useState('')
  const fileRef = useRef(null)
  const previewRef = useRef('')

  const fields = useMemo(() => buildFields(role), [role])
  const completion = user?.profile_completion || user?.profile?.profile_completion || null
  const missing = completion?.missing || []

  const covered = useMemo(() => {
    const names = new Set(fields.map((field) => field.name))
    fields.forEach((field) => (field.aliases || []).forEach((alias) => names.add(alias)))
    names.add('profile_picture')
    names.add('profilePicture')
    return names
  }, [fields])

  const extraFields = useMemo(
    () =>
      missing
        .filter((item) => item?.field && !covered.has(item.field) && item.field !== 'email')
        .map((item) => ({
          name: item.field,
          label: item.label || item.field,
          group: 'Profile completion',
        })),
    [missing, covered],
  )

  const allFields = useMemo(() => [...fields, ...extraFields], [fields, extraFields])

  useEffect(() => {
    if (dirty || !user) return
    const next = {}
    allFields.forEach((field) => {
      next[field.name] = String(initialValue(user, field.name) ?? '')
    })
    setForm(next)
  }, [user, dirty, allFields])

  useEffect(
    () => () => {
      if (previewRef.current) URL.revokeObjectURL(previewRef.current)
    },
    [],
  )

  useEffect(() => {
    if (focus !== 'availability') return undefined
    const frame = requestAnimationFrame(() => {
      document.getElementById('availability')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    })
    return () => cancelAnimationFrame(frame)
  }, [focus])

  const update = (event) => {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
    setErrors((current) => ({ ...current, [name]: undefined }))
    setError('')
    setDirty(true)
  }

  const handlePicture = (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    if (file.size > 5 * 1024 * 1024) {
      setError('Profile picture must be under 5 MB.')
      return
    }
    if (previewRef.current) URL.revokeObjectURL(previewRef.current)
    const url = URL.createObjectURL(file)
    previewRef.current = url
    setPreview(url)
    setPicture(file)
    setDirty(true)
    setError('')
  }

  const fieldValue = (name) => form[name] ?? String(initialValue(user, name) ?? '')

  const renderField = (field) => {
    const commonProps = {
      id: field.name,
      name: field.name,
      label: field.label,
      value: fieldValue(field.name),
      onChange: update,
      error: errors[field.name],
      hint: field.hint,
      required: field.required,
      disabled: field.readOnly,
      placeholder: field.placeholder,
      type: field.type === 'number' ? 'number' : field.type === 'textarea' ? undefined : field.type,
      inputMode: field.inputMode,
      maxLength: field.maxLength,
      className: field.className,
      ...(field.type === 'textarea' ? { multiline: true, rows: field.rows } : {}),
    }

    return (
      <div key={field.name} className={field.className}>
        {(field.aliases || []).map((alias) => (
          <span key={alias} id={alias} className="sr-only" />
        ))}
        {field.type === 'select' ? (
          <SelectField
            {...commonProps}
            type={undefined}
            options={field.options || []}
            placeholder={`Select ${field.label.toLowerCase()}`}
          />
        ) : (
          <InputField {...commonProps} />
        )}
      </div>
    )
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    setErrors({})
    try {
      const payload = new FormData()
      allFields.forEach((field) => {
        if (field.readOnly) return
        const value = fieldValue(field.name)
        const isEmpty = value === '' || value === null || value === undefined
        if (!isEmpty) {
          payload.append(field.name, value)
        } else if (clearableFields.has(field.name)) {
          payload.append(field.name, '')
        }
      })
      if (picture) payload.append('profile_picture', picture)
      await updateProfile(payload)
      setToast('Profile updated successfully.')
      setDirty(false)
      setPicture(null)
      setPreview('')
      if (fileRef.current) fileRef.current.value = ''
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Unable to save your profile.'))
      setErrors(getApiFieldErrors(requestError))
    } finally {
      setSaving(false)
    }
  }

  const isFocusedAvailability = focus === 'availability' && role === 'worker'
  const orderedGroups = isFocusedAvailability
    ? ['Availability & preferences', ...groupOrder.filter((group) => group !== 'Availability & preferences')]
    : groupOrder

  if (authLoading) {
    return (
      <DashboardLayout
        role={role}
        title={isFocusedAvailability ? 'Availability settings' : 'Profile settings'}
        subtitle="Loading your account details…"
      >
        <LoadingState label="Loading your profile…" />
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout
      role={role}
      title={isFocusedAvailability ? 'Availability settings' : 'Profile settings'}
      subtitle={
        isFocusedAvailability
          ? 'Tell employers when you are available for work.'
          : 'Keep your details current so employers and workers can find you.'
      }
    >
      <Toast message={toast} onClose={() => setToast('')} />

      <PageHeader
        eyebrow="Account"
        title={isFocusedAvailability ? 'Your availability' : 'Edit your profile'}
        description="Changes are saved directly to your Servana account."
      />

      {error && (
        <div className="mb-5 flex items-center gap-3 rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <AlertCircle className="h-5 w-5 shrink-0" />
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-6 animate-fade-up">
        <div className="grid gap-6 xl:grid-cols-3">
          <div className="space-y-6 xl:col-span-2">
            <SectionCard title="Profile photo" description="A clear photo helps build trust with other users.">
              <div className="flex flex-wrap items-center gap-4 rounded-xl border border-dashed border-slate-300 bg-cloud p-4">
                <div className="relative">
                  <ProfileAvatar
                    name={user?.full_name || 'Your photo'}
                    src={preview || initialValue(user, 'profile_picture') || initialValue(user, 'profilePicture')}
                    tone={role === 'employer' ? 'navy' : 'teal'}
                    size="lg"
                    ring
                  />
                  <span id="profile_picture" className="sr-only" />
                  <span id="profilePicture" className="sr-only" />
                </div>
                <div className="min-w-[180px] flex-1">
                  <p className="text-[13px] font-semibold text-navy-800">
                    Upload a profile picture
                  </p>
                  <p className="mt-1 text-xs text-slate-400">JPG or PNG, up to 5 MB. Optional.</p>
                  <input
                    ref={fileRef}
                    id="profilePictureUpload"
                    type="file"
                    accept="image/png,image/jpeg"
                    onChange={handlePicture}
                    className="hidden"
                  />
                  <label
                    htmlFor="profilePictureUpload"
                    className="mt-3 inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-bold text-navy-800 transition hover:border-teal-300 hover:text-teal-700"
                  >
                    <Camera className="h-3.5 w-3.5" />
                    {picture ? 'Change photo' : 'Choose photo'}
                  </label>
                </div>
              </div>
            </SectionCard>

            {orderedGroups.map((group) => {
              const groupFields = allFields.filter((field) => field.group === group)
              if (groupFields.length === 0) return null
              return (
                <SectionCard
                  key={group}
                  title={group}
                  description={
                    group === 'Availability & preferences'
                      ? 'Set the schedule employers should see on your profile.'
                      : group === 'Profile completion'
                        ? 'Add the remaining fields requested by your profile checklist.'
                        : 'Fields marked with an asterisk are required.'
                  }
                >
                  <div className="grid gap-4 sm:grid-cols-2">
                    {groupFields.map(renderField)}
                  </div>
                </SectionCard>
              )
            })}

            <div className="flex flex-wrap justify-end gap-3">
              <Button type="submit" disabled={saving}>
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                Save changes
              </Button>
            </div>
          </div>

          <div className="space-y-6">
            <ProfileCompletion
              completion={completion}
              profilePath={role === 'employer' ? '/employer/profile' : '/worker/profile'}
            />

            <SectionCard title="Missing details" description="Jump straight to a field from your checklist.">
              {missing.length === 0 ? (
                <p className="flex items-center gap-2 text-sm text-teal-700">
                  <CheckCircle2 className="h-4 w-4" /> Your profile has no missing fields.
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {missing.map((item) => (
                    <a
                      key={item.field}
                      href={`#${item.field}`}
                      className="pill bg-amber-50 text-amber-700 hover:bg-amber-100"
                    >
                      {item.label || item.field}
                    </a>
                  ))}
                </div>
              )}
            </SectionCard>

            <SectionCard title="Account status" description="Verification is managed by the Servana team.">
              <div className="flex items-center gap-3 rounded-xl bg-cloud p-4">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                  <BadgeCheck className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-sm font-bold text-navy-900">
                    {user?.is_verified ? 'Verified account' : 'Verification pending'}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {user?.email || 'No email on file'}
                  </p>
                </div>
              </div>
            </SectionCard>
          </div>
        </div>
      </form>
    </DashboardLayout>
  )
}
