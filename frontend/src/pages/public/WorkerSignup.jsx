import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  ArrowRight,
  BadgeCheck,
  BriefcaseBusiness,
  Camera,
  IdCard,
  Loader2,
  LockKeyhole,
  MapPin,
  Sparkles,
  UserRound,
} from 'lucide-react'

import AuthLayout from '../../components/AuthLayout'
import InputField from '../../components/InputField'
import SelectField from '../../components/SelectField'
import Button from '../../components/Button'
import ProfileAvatar from '../../components/ProfileAvatar'
import { indianStates } from '../../data/demoData'
import { useAuth } from '../../context/AuthContext'
import { getApiErrorMessage, getApiFieldErrors } from '../../services/api'
import {
  isEmail,
  isMobile,
  isPincode,
  isRequired,
  isStrongPassword,
  mapApiFieldErrors,
} from '../../utils/validation'

const workerCategories = [
  'Labour / General Workers',
  'Skilled Workers',
  'Professional Services',
  'Volunteers',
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

/** Accept legacy employment-type values if a saved form is reused. */
function normalizeEmploymentType(value) {
  const legacy = {
    'Full-time': 'Full Time',
    'Part-time': 'Part Time',
    'Daily wage': 'Daily Wage',
  }
  return legacy[value] || value
}
const availabilityOptions = [
  'Available now',
  'Within a week',
  'Weekends only',
  'Evenings only',
  'Flexible',
]

const fieldMap = {
  full_name: 'fullName',
  phone: 'mobile',
  expected_salary: 'expectedWage',
  trade_specialty: 'tradeSpecialty',
  service_specialisation: 'serviceSpecialisation',
  cause_interest: 'causeInterest',
  work_preference: 'workPreference',
  pin_code: 'pincode',
  profile_picture: 'profilePicture',
}

const initialForm = {
  fullName: '',
  email: '',
  mobile: '',
  password: '',
  confirmPassword: '',
  profilePicture: null,
  category: '',
  profession: '',
  skills: '',
  experience: '',
  expectedWage: '',
  wageType: '',
  employmentType: '',
  city: '',
  state: '',
  area: '',
  pincode: '',
  bio: '',
  availability: '',
  tradeSpecialty: '',
  serviceSpecialisation: '',
  certification: '',
  causeInterest: '',
  workPreference: '',
  terms: false,
}

function validate(form) {
  const errors = {}

  if (!isRequired(form.fullName)) errors.fullName = 'Please enter your full name.'
  if (!isRequired(form.email)) errors.email = 'Email is required.'
  else if (!isEmail(form.email)) errors.email = 'Enter a valid email address.'
  if (!isRequired(form.mobile)) errors.mobile = 'Mobile number is required.'
  else if (!isMobile(form.mobile)) errors.mobile = 'Enter a valid 10-digit Indian mobile number.'
  if (!isRequired(form.password)) errors.password = 'Password is required.'
  else if (!isStrongPassword(form.password))
    errors.password = 'Use at least 8 characters with a letter and a number.'
  if (!isRequired(form.confirmPassword)) errors.confirmPassword = 'Confirm your password.'
  else if (form.confirmPassword !== form.password) errors.confirmPassword = 'Passwords do not match.'

  if (!isRequired(form.category)) errors.category = 'Choose a worker category.'
  if (!isRequired(form.profession)) errors.profession = 'Tell us your profession.'
  if (!isRequired(form.skills)) errors.skills = 'Add at least one skill.'
  if (!isRequired(form.experience)) errors.experience = 'Select your experience level.'
  if (form.category !== 'Volunteers') {
    if (!isRequired(form.expectedWage)) errors.expectedWage = 'Enter your expected pay.'
    else if (Number(form.expectedWage) <= 0) errors.expectedWage = 'Enter an amount greater than zero.'
    if (!isRequired(form.wageType)) errors.wageType = 'Select a pay basis.'
  }
  if (!isRequired(form.employmentType)) errors.employmentType = 'Select an employment type.'

  if (form.category === 'Skilled Workers' && !isRequired(form.tradeSpecialty))
    errors.tradeSpecialty = 'Enter your trade speciality.'
  if (form.category === 'Professional Services' && !isRequired(form.serviceSpecialisation))
    errors.serviceSpecialisation = 'Select a specialisation.'
  if (form.category === 'Volunteers' && !isRequired(form.causeInterest))
    errors.causeInterest = 'Choose a cause you are interested in.'
  if (form.category === 'Labour / General Workers' && !isRequired(form.workPreference))
    errors.workPreference = 'Select a work preference.'

  if (!isRequired(form.city)) errors.city = 'City is required.'
  if (!isRequired(form.state)) errors.state = 'State is required.'
  if (!isRequired(form.area)) errors.area = 'Area or locality is required.'
  if (!isRequired(form.pincode)) errors.pincode = 'PIN code is required.'
  else if (!isPincode(form.pincode)) errors.pincode = 'Enter a valid 6-digit PIN code.'
  if (!isRequired(form.bio)) errors.bio = 'Write a short bio.'
  else if (form.bio.trim().length < 30) errors.bio = 'Add at least 30 characters so employers know you.'
  if (!isRequired(form.availability)) errors.availability = 'Select your availability.'
  if (!form.terms) errors.terms = 'Please accept the terms to continue.'

  return errors
}

function GroupHeading({ icon: Icon, children }) {
  return (
    <div className="mb-4 flex items-center gap-2 border-b border-slate-100 pb-3">
      <Icon className="h-4 w-4 text-teal-600" />
      <h2 className="text-sm font-bold text-navy-900">{children}</h2>
    </div>
  )
}

export default function WorkerSignup() {
  const { registerWorker } = useAuth()
  const [form, setForm] = useState(initialForm)
  const [errors, setErrors] = useState({})
  const [apiError, setApiError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [preview, setPreview] = useState('')
  const fileRef = useRef(null)
  const previewRef = useRef('')
  const navigate = useNavigate()

  useEffect(
    () => () => {
      if (previewRef.current) URL.revokeObjectURL(previewRef.current)
    },
    [],
  )

  const update = (event) => {
    const { name, type, checked, value } = event.target
    setForm((current) => ({ ...current, [name]: type === 'checkbox' ? checked : value }))
    setErrors((current) => ({ ...current, [name]: undefined }))
    setApiError('')
  }

  const handleFile = (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    if (file.size > 5 * 1024 * 1024) {
      setErrors((current) => ({ ...current, profilePicture: 'Image must be under 5 MB.' }))
      return
    }
    if (previewRef.current) URL.revokeObjectURL(previewRef.current)
    const url = URL.createObjectURL(file)
    previewRef.current = url
    setPreview(url)
    setForm((current) => ({ ...current, profilePicture: file }))
    setErrors((current) => ({ ...current, profilePicture: undefined }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const nextErrors = validate(form)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      window.scrollTo({ top: 220, behavior: 'smooth' })
      return
    }

    setSubmitting(true)
    setApiError('')

    const payload = new FormData()
    const append = (key, value) => {
      if (value !== null && value !== undefined && value !== '') payload.append(key, value)
    }

    append('full_name', form.fullName.trim())
    append('email', form.email.trim())
    append('phone', form.mobile.trim())
    append('password', form.password)
    append('confirm_password', form.confirmPassword)
    append('category', form.category)
    append('profession', form.profession.trim())
    append('skills', form.skills.trim())
    append('experience', form.experience)
    append('employment_type', normalizeEmploymentType(form.employmentType))
    append('city', form.city.trim())
    append('state', form.state)
    append('area', form.area.trim())
    append('pin_code', form.pincode.trim())
    append('bio', form.bio.trim())
    append('availability', form.availability)

    if (form.category !== 'Volunteers') {
      append('expected_salary', form.expectedWage)
      append('wage_type', form.wageType)
    }
    append('trade_specialty', form.tradeSpecialty)
    append('service_specialisation', form.serviceSpecialisation)
    append('certification', form.certification)
    append('cause_interest', form.causeInterest)
    append('work_preference', form.workPreference)
    if (form.profilePicture) append('profile_picture', form.profilePicture)

    try {
      await registerWorker(payload)
      navigate('/worker/dashboard')
    } catch (error) {
      setApiError(getApiErrorMessage(error, 'Unable to create your profile. Please try again.'))
      setErrors((current) => ({
        ...current,
        ...mapApiFieldErrors(getApiFieldErrors(error), fieldMap),
      }))
      window.scrollTo({ top: 220, behavior: 'smooth' })
    } finally {
      setSubmitting(false)
    }
  }

  const skillChips = form.skills
    .split(',')
    .map((skill) => skill.trim())
    .filter(Boolean)
    .slice(0, 5)

  return (
    <AuthLayout
      eyebrow="Worker registration"
      title="Create your worker profile"
      description="Show employers what you can do, where you are and what kind of work you are looking for."
      sideTitle="Your skills, your terms"
      sideDescription="Build a profile that puts your experience first and helps you find work close by."
      sideItems={[
        'Choose from four worker categories',
        'Set expected pay and availability',
        'Get discovered by nearby employers',
      ]}
      footer={
        <p className="text-sm text-slate-500">
          Already registered as a worker?{' '}
          <Link to="/login" className="font-bold text-teal-700 hover:text-teal-800">
            Log in
          </Link>
        </p>
      }
    >
      {apiError && (
        <div className="mb-5 flex gap-2 rounded-xl border border-rose-100 bg-rose-50 p-3 text-xs leading-5 text-rose-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          {apiError}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-7">
        <section>
          <GroupHeading icon={UserRound}>Account details</GroupHeading>
          <div className="grid gap-4 sm:grid-cols-2">
            <InputField
              label="Full Name"
              name="fullName"
              placeholder="Ananya Rao"
              icon={UserRound}
              value={form.fullName}
              onChange={update}
              error={errors.fullName}
              required
            />
            <InputField
              label="Email"
              name="email"
              type="email"
              placeholder="ananya@example.com"
              icon={IdCard}
              value={form.email}
              onChange={update}
              error={errors.email}
              required
            />
            <InputField
              label="Mobile Number"
              name="mobile"
              type="tel"
              inputMode="numeric"
              maxLength={10}
              placeholder="9876543210"
              icon={IdCard}
              value={form.mobile}
              onChange={update}
              error={errors.mobile}
              required
            />
            <div className="grid grid-cols-2 gap-3">
              <InputField
                label="Password"
                name="password"
                type="password"
                passwordToggle
                placeholder="Min. 8 characters"
                icon={LockKeyhole}
                value={form.password}
                onChange={update}
                error={errors.password}
                required
              />
              <InputField
                label="Confirm Password"
                name="confirmPassword"
                type="password"
                passwordToggle
                placeholder="Repeat password"
                icon={LockKeyhole}
                value={form.confirmPassword}
                onChange={update}
                error={errors.confirmPassword}
                required
              />
            </div>
          </div>
        </section>

        <section>
          <GroupHeading icon={Camera}>Profile picture</GroupHeading>
          <div className="flex flex-wrap items-center gap-4 rounded-xl border border-dashed border-slate-300 bg-cloud p-4">
            <ProfileAvatar
              name={form.fullName || 'Your photo'}
              src={preview}
              tone="teal"
              size="lg"
              ring
            />
            <div className="min-w-[180px] flex-1">
              <p className="text-[13px] font-semibold text-navy-800">
                Add a clear photo to build trust
              </p>
              <p className="mt-1 text-xs text-slate-400">JPG or PNG, up to 5 MB. Optional.</p>
              <input
                ref={fileRef}
                type="file"
                accept="image/png,image/jpeg"
                onChange={handleFile}
                className="hidden"
                id="profilePicture"
              />
              <label
                htmlFor="profilePicture"
                className="mt-3 inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-bold text-navy-800 transition hover:border-teal-300 hover:text-teal-700"
              >
                <Camera className="h-3.5 w-3.5" />
                {preview ? 'Change photo' : 'Upload photo'}
              </label>
              {errors.profilePicture && (
                <p className="mt-2 text-xs font-medium text-rose-600">{errors.profilePicture}</p>
              )}
            </div>
          </div>
        </section>

        <section>
          <GroupHeading icon={BriefcaseBusiness}>Work details</GroupHeading>
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField
              label="Worker Category"
              name="category"
              options={workerCategories}
              placeholder="Select a category"
              value={form.category}
              onChange={update}
              error={errors.category}
              required
            />
            <InputField
              label="Profession"
              name="profession"
              placeholder="e.g. Electrician, Tutor, Delivery partner"
              value={form.profession}
              onChange={update}
              error={errors.profession}
              required
            />
            <InputField
              label="Skills"
              name="skills"
              placeholder="Wiring, Appliance repair, Safety checks"
              value={form.skills}
              onChange={update}
              error={errors.skills}
              hint="Separate each skill with a comma."
              required
              className="sm:col-span-2"
            />
            {skillChips.length > 0 && (
              <div className="flex flex-wrap gap-1.5 sm:col-span-2">
                {skillChips.map((skill) => (
                  <span key={skill} className="pill bg-teal-50 text-teal-700">
                    <BadgeCheck className="h-3 w-3" /> {skill}
                  </span>
                ))}
              </div>
            )}
            <SelectField
              label="Experience"
              name="experience"
              options={experienceOptions}
              placeholder="Select experience"
              value={form.experience}
              onChange={update}
              error={errors.experience}
              required
            />
            <SelectField
              label="Employment Type"
              name="employmentType"
              options={employmentTypes}
              placeholder="Select employment type"
              value={form.employmentType}
              onChange={update}
              error={errors.employmentType}
              required
            />
            {form.category !== 'Volunteers' && (
              <>
                <InputField
                  label="Expected Salary / Daily Wage"
                  name="expectedWage"
                  type="number"
                  min="0"
                  placeholder="e.g. 650"
                  value={form.expectedWage}
                  onChange={update}
                  error={errors.expectedWage}
                  required
                />
                <SelectField
                  label="Pay Basis"
                  name="wageType"
                  options={wageTypes}
                  placeholder="Select pay basis"
                  value={form.wageType}
                  onChange={update}
                  error={errors.wageType}
                  required
                />
              </>
            )}
          </div>

          {form.category === 'Skilled Workers' && (
            <InputField
              label="Trade Speciality"
              name="tradeSpecialty"
              placeholder="e.g. Residential electrical work"
              value={form.tradeSpecialty}
              onChange={update}
              error={errors.tradeSpecialty}
              className="mt-4"
              required
            />
          )}

          {form.category === 'Professional Services' && (
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <SelectField
                label="Service Specialisation"
                name="serviceSpecialisation"
                options={['Design', 'Tutoring', 'Accounting', 'Consulting', 'Health & wellness', 'Other']}
                placeholder="Select specialisation"
                value={form.serviceSpecialisation}
                onChange={update}
                error={errors.serviceSpecialisation}
                required
              />
              <InputField
                label="License / Certification"
                name="certification"
                placeholder="Optional"
                value={form.certification}
                onChange={update}
              />
            </div>
          )}

          {form.category === 'Volunteers' && (
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <SelectField
                label="Cause Interests"
                name="causeInterest"
                options={['Community cleaning', 'Education', 'Health camps', 'Environment', 'Events support', 'Other']}
                placeholder="Select a cause"
                value={form.causeInterest}
                onChange={update}
                error={errors.causeInterest}
                required
              />
              <div className="rounded-xl bg-teal-50 p-4 text-xs leading-5 text-teal-800">
                Volunteer roles are unpaid. Expected pay fields are hidden for this category.
              </div>
            </div>
          )}

          {form.category === 'Labour / General Workers' && (
            <SelectField
              label="Work Preference"
              name="workPreference"
              options={['Indoor work', 'Outdoor work', 'Both', 'Heavy lifting', 'Light duties']}
              placeholder="Select work preference"
              value={form.workPreference}
              onChange={update}
              error={errors.workPreference}
              className="mt-4"
              required
            />
          )}
        </section>

        <section>
          <GroupHeading icon={MapPin}>Location & availability</GroupHeading>
          <div className="grid gap-4 sm:grid-cols-2">
            <InputField
              label="City"
              name="city"
              placeholder="Bengaluru"
              value={form.city}
              onChange={update}
              error={errors.city}
              required
            />
            <SelectField
              label="State"
              name="state"
              options={indianStates}
              placeholder="Select state"
              value={form.state}
              onChange={update}
              error={errors.state}
              required
            />
            <InputField
              label="Area"
              name="area"
              placeholder="Jayanagar"
              value={form.area}
              onChange={update}
              error={errors.area}
              required
            />
            <InputField
              label="PIN Code"
              name="pincode"
              inputMode="numeric"
              maxLength={6}
              placeholder="560011"
              value={form.pincode}
              onChange={update}
              error={errors.pincode}
              required
            />
            <SelectField
              label="Availability"
              name="availability"
              options={availabilityOptions}
              placeholder="Select availability"
              value={form.availability}
              onChange={update}
              error={errors.availability}
              className="sm:col-span-2"
              required
            />
            <InputField
              label="Short Bio"
              name="bio"
              multiline
              rows={4}
              placeholder="Tell employers about your experience, the work you enjoy and how you like to work…"
              value={form.bio}
              onChange={update}
              error={errors.bio}
              hint={`${form.bio.trim().length}/30 characters minimum`}
              className="sm:col-span-2"
              required
            />
          </div>
        </section>

        <div>
          <label className="flex cursor-pointer items-start gap-3 rounded-xl bg-cloud p-4">
            <input
              type="checkbox"
              name="terms"
              checked={form.terms}
              onChange={update}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
            />
            <span className="text-xs leading-5 text-slate-600">
              I confirm the information is accurate and agree to use Servana respectfully.
              {errors.terms && <span className="mt-1 block font-medium text-rose-600">{errors.terms}</span>}
            </span>
          </label>
        </div>

        <Button type="submit" size="lg" fullWidth disabled={submitting}>
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> Creating profile…
            </>
          ) : (
            <>
              Create worker profile <ArrowRight className="h-4 w-4" />
            </>
          )}
        </Button>

        <p className="flex items-center justify-center gap-1.5 text-center text-[11px] text-slate-400">
          <Sparkles className="h-3 w-3" />
          Your profile and photo are stored securely by the Django REST API.
        </p>
      </form>
    </AuthLayout>
  )
}
