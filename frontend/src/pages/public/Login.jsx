import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  ArrowRight,
  BriefcaseBusiness,
  CheckCircle2,
  Info,
  Loader2,
  LockKeyhole,
  UserRound,
} from 'lucide-react'

import AuthLayout from '../../components/AuthLayout'
import InputField from '../../components/InputField'
import Button from '../../components/Button'
import { useAuth } from '../../context/AuthContext'
import { getApiErrorMessage, getApiFieldErrors } from '../../services/api'
import { isEmail, isMobile } from '../../utils/validation'

const roles = [
  { id: 'employer', label: 'Employer', icon: BriefcaseBusiness },
  { id: 'worker', label: 'Worker', icon: UserRound },
]

export default function Login() {
  const { signIn } = useAuth()
  const [role, setRole] = useState('employer')
  const [form, setForm] = useState({ identifier: '', password: '' })
  const [errors, setErrors] = useState({})
  const [apiError, setApiError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [resetNote, setResetNote] = useState(false)
  const navigate = useNavigate()

  const update = (event) => {
    const { name, type, checked, value } = event.target
    setForm((current) => ({ ...current, [name]: type === 'checkbox' ? checked : value }))
    setErrors((current) => ({ ...current, [name]: undefined }))
    setApiError('')
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const nextErrors = {}

    if (!form.identifier.trim()) {
      nextErrors.identifier = 'Enter your email or mobile number.'
    } else if (form.identifier.includes('@') && !isEmail(form.identifier)) {
      nextErrors.identifier = 'Enter a valid email address.'
    } else if (!form.identifier.includes('@') && !isMobile(form.identifier)) {
      nextErrors.identifier = 'Enter a valid 10-digit mobile number.'
    }
    if (!form.password) nextErrors.password = 'Enter your password.'

    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setSubmitting(true)
    setApiError('')

    try {
      const data = await signIn({
        identifier: form.identifier.trim(),
        password: form.password,
      })

      // The backend role is authoritative; the role toggle is only a UI hint.
      const path = data?.user?.role === 'EMPLOYER'
        ? '/employer/dashboard'
        : '/worker/dashboard'
      navigate(path)
    } catch (error) {
      setApiError(getApiErrorMessage(error, 'Unable to log in. Please try again.'))
      const remote = getApiFieldErrors(error)
      if (remote.identifier || remote.detail) {
        setErrors((current) => ({
          ...current,
          identifier: remote.identifier || remote.detail,
        }))
      }
    } finally {
      setSubmitting(false)
    }
  }

  const fillDemo = () => {
    setForm({ identifier: 'demo@servana.in', password: 'Demo@12345', remember: true })
    setErrors({})
    setApiError('')
  }

  return (
    <AuthLayout
      eyebrow="Welcome back"
      title="Log in to Servana"
      description="One secure login for employers and workers. Your account role opens the right workspace."
      sideTitle="Good to see you again"
      sideDescription="Pick up where you left off — review opportunities, manage profiles and keep local work moving."
      sideItems={[
        'Employer workspace: hiring and worker search',
        'Worker workspace: jobs and applications',
        'Sessions protected with JWT and httpOnly cookies',
      ]}
      footer={
        <p className="text-sm text-slate-500">
          New to Servana?{' '}
          <Link to="/register" className="font-bold text-teal-700 hover:text-teal-800">
            Create an account
          </Link>
        </p>
      }
    >
      <div className="grid grid-cols-2 gap-2 rounded-xl bg-cloud p-1.5">
        {roles.map((item) => {
          const Icon = item.icon
          const active = role === item.id
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setRole(item.id)}
              aria-pressed={active}
              className={`flex h-10 items-center justify-center gap-2 rounded-lg text-sm font-semibold transition ${
                active
                  ? 'bg-white text-navy-900 shadow-soft'
                  : 'text-slate-500 hover:text-navy-800'
              }`}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </button>
          )
        })}
      </div>
      <p className="mt-2 text-center text-[11px] text-slate-400">
        Your database role determines the workspace after login.
      </p>

      {apiError && (
        <div className="mt-5 flex gap-2 rounded-xl border border-rose-100 bg-rose-50 p-3 text-xs leading-5 text-rose-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          {apiError}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
        <InputField
          label="Email or Mobile Number"
          name="identifier"
          type="text"
          placeholder="you@example.com or 9876543210"
          autoComplete="username"
          value={form.identifier}
          onChange={update}
          error={errors.identifier}
          required
        />

        <div>
          <InputField
            label="Password"
            name="password"
            type="password"
            passwordToggle
            placeholder="Enter your password"
            autoComplete="current-password"
            icon={LockKeyhole}
            value={form.password}
            onChange={update}
            error={errors.password}
            required
          />
          <button
            type="button"
            onClick={() => setResetNote((value) => !value)}
            className="mt-2 text-xs font-bold text-teal-700 hover:text-teal-800"
          >
            Forgot password?
          </button>
          {resetNote && (
            <div className="mt-3 flex gap-2 rounded-xl border border-teal-100 bg-teal-50 p-3 text-xs leading-5 text-teal-800">
              <Info className="mt-0.5 h-4 w-4 shrink-0" />
              Password reset will be connected to the Django REST API in a later update.
            </div>
          )}
        </div>

        <Button type="submit" size="lg" fullWidth disabled={submitting}>
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> Logging in…
            </>
          ) : (
            <>
              Log in <ArrowRight className="h-4 w-4" />
            </>
          )}
        </Button>
      </form>

      <div className="mt-6 rounded-xl border border-slate-200 bg-cloud p-4">
        <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
          Backend demo access
        </p>
        <p className="mt-2 text-xs leading-5 text-slate-500">
          Create an account through the signup forms, or use seeded demo credentials from the setup
          guide. Authentication is verified by Django, not by this page.
        </p>
        <button
          type="button"
          onClick={fillDemo}
          className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-teal-700 hover:text-teal-800"
        >
          <CheckCircle2 className="h-3.5 w-3.5" /> Fill demo credentials
        </button>
      </div>
    </AuthLayout>
  )
}
