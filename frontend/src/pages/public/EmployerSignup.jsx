import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  ArrowRight,
  Building2,
  IdCard,
  Loader2,
  LockKeyhole,
  MapPin,
  UserRound,
} from 'lucide-react'

import AuthLayout from '../../components/AuthLayout'
import InputField from '../../components/InputField'
import SelectField from '../../components/SelectField'
import Button from '../../components/Button'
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

const initialForm = {
  fullName: '',
  email: '',
  mobile: '',
  password: '',
  confirmPassword: '',
  businessName: '',
  businessType: '',
  city: '',
  state: '',
  area: '',
  pincode: '',
  terms: false,
}

const businessTypes = [
  'Sole proprietorship',
  'Small business',
  'Startup',
  'Enterprise',
  'NGO / Community organisation',
  'Other',
]

const fieldMap = {
  full_name: 'fullName',
  phone: 'mobile',
  business_name: 'businessName',
  business_type: 'businessType',
  pin_code: 'pincode',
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
  if (!isRequired(form.businessType)) errors.businessType = 'Select a business type.'
  if (!isRequired(form.city)) errors.city = 'City is required.'
  if (!isRequired(form.state)) errors.state = 'State is required.'
  if (!isRequired(form.area)) errors.area = 'Area or locality is required.'
  if (!isRequired(form.pincode)) errors.pincode = 'PIN code is required.'
  else if (!isPincode(form.pincode)) errors.pincode = 'Enter a valid 6-digit PIN code.'
  if (!form.terms) errors.terms = 'Please accept the terms to continue.'

  return errors
}

export default function EmployerSignup() {
  const { registerEmployer } = useAuth()
  const [form, setForm] = useState(initialForm)
  const [errors, setErrors] = useState({})
  const [apiError, setApiError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const navigate = useNavigate()

  const update = (event) => {
    const { name, type, checked, value } = event.target
    setForm((current) => ({ ...current, [name]: type === 'checkbox' ? checked : value }))
    setErrors((current) => ({ ...current, [name]: undefined }))
    setApiError('')
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const nextErrors = validate(form)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setSubmitting(true)
    setApiError('')

    try {
      await registerEmployer({
        full_name: form.fullName.trim(),
        email: form.email.trim(),
        phone: form.mobile.trim(),
        password: form.password,
        confirm_password: form.confirmPassword,
        business_name: form.businessName.trim(),
        business_type: form.businessType,
        city: form.city.trim(),
        state: form.state,
        area: form.area.trim(),
        pin_code: form.pincode.trim(),
      })
      navigate('/employer/dashboard')
    } catch (error) {
      setApiError(getApiErrorMessage(error, 'Unable to create your account. Please try again.'))
      setErrors((current) => ({
        ...current,
        ...mapApiFieldErrors(getApiFieldErrors(error), fieldMap),
      }))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      eyebrow="Employer registration"
      title="Create your employer account"
      description="Tell us a little about you and your business so local workers know who they are working with."
      sideTitle="Hire with confidence"
      sideDescription="Build a clear employer profile, discover nearby skills and invite the right people for the job."
      sideItems={[
        'Publish work with clear location details',
        'Compare skills, experience and ratings',
        'Keep hiring conversations in one place',
      ]}
      footer={
        <p className="text-sm text-slate-500">
          Already registered as an employer?{' '}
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
          <div className="mb-4 flex items-center gap-2 border-b border-slate-100 pb-3">
            <UserRound className="h-4 w-4 text-teal-600" />
            <h2 className="text-sm font-bold text-navy-900">Account details</h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <InputField
              label="Full Name"
              name="fullName"
              placeholder="Aarav Mehta"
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
              placeholder="aarav@example.com"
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
          <div className="mb-4 flex items-center gap-2 border-b border-slate-100 pb-3">
            <Building2 className="h-4 w-4 text-teal-600" />
            <h2 className="text-sm font-bold text-navy-900">Business details</h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <InputField
              label="Business Name"
              name="businessName"
              placeholder="Optional"
              icon={Building2}
              value={form.businessName}
              onChange={update}
              hint="Leave blank if you are hiring as an individual."
            />
            <SelectField
              label="Business Type"
              name="businessType"
              options={businessTypes}
              placeholder="Select business type"
              value={form.businessType}
              onChange={update}
              error={errors.businessType}
              required
            />
          </div>
        </section>

        <section>
          <div className="mb-4 flex items-center gap-2 border-b border-slate-100 pb-3">
            <MapPin className="h-4 w-4 text-teal-600" />
            <h2 className="text-sm font-bold text-navy-900">Your location</h2>
          </div>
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
              placeholder="Indiranagar"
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
              placeholder="560038"
              value={form.pincode}
              onChange={update}
              error={errors.pincode}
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
              I agree to use Servana for legitimate hiring and agree to the platform terms.
              {errors.terms && <span className="mt-1 block font-medium text-rose-600">{errors.terms}</span>}
            </span>
          </label>
        </div>

        <Button type="submit" size="lg" fullWidth disabled={submitting}>
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> Creating account…
            </>
          ) : (
            <>
              Create employer account <ArrowRight className="h-4 w-4" />
            </>
          )}
        </Button>

        <p className="text-center text-[11px] text-slate-400">
          Your account is created securely by the Django REST API. Your role is stored server-side.
        </p>
      </form>
    </AuthLayout>
  )
}
