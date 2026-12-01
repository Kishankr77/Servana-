import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Plus,
  Search,
  Sparkles,
  X,
} from 'lucide-react'

import DashboardLayout from '../../components/DashboardLayout'
import Button from '../../components/Button'
import InputField from '../../components/InputField'
import SelectField from '../../components/SelectField'
import ServiceCard from '../../components/ServiceCard'
import Toast from '../../components/Toast'
import {
  PageHeader,
  SectionCard,
  StatCard,
} from '../../components/DashboardParts'
import { EmptyState, LoadingState } from '../../components/StateViews'
import { useAuth } from '../../context/AuthContext'
import useApiList from '../../hooks/useApiList'
import { getApiErrorMessage, serviceService } from '../../services/api'

const PRICING_TYPES = ['Per hour', 'Per day', 'Project', 'Per month']
const AVAILABILITY = ['Available now', 'Within a week', 'Weekends only', 'Evenings only', 'Flexible']

const emptyForm = {
  title: '',
  description: '',
  category: '',
  price: '',
  pricing_type: 'Per day',
  city: '',
  state: '',
  area: '',
  pin_code: '',
  availability: 'Available now',
}

export default function Services({ role = 'worker' }) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const isEmployer = user?.role === 'EMPLOYER' || role === 'employer'
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const [city, setCity] = useState('')
  const [availability, setAvailability] = useState('')
  const [categories, setCategories] = useState([])
  const [form, setForm] = useState(emptyForm)
  const [images, setImages] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [busy, setBusy] = useState(false)
  const [toast, setToast] = useState('')
  const [error, setError] = useState('')

  const params = {
    q: query,
    category,
    city,
    availability,
  }
  Object.keys(params).forEach((key) => {
    if (!params[key]) delete params[key]
  })

  const {
    items: services,
    loading,
    error: listError,
    reload,
  } = useApiList(() => serviceService.list(params), [query, category, city, availability], 'Unable to load services.')

  const {
    items: myServices,
    reload: reloadMine,
  } = useApiList(
    () => (isEmployer ? Promise.resolve([]) : serviceService.list({ mine: 1 })),
    [isEmployer],
    'Unable to load your services.',
  )

  useEffect(() => {
    let active = true
    serviceService
      .categories()
      .then((items) => {
        if (active) setCategories(items)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  const requestBooking = (service) => {
    navigate(`/employer/service-bookings?service=${service.id}`)
  }

  const updateForm = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }))
  }

  const submitService = async (event) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      const payload = new FormData()
      Object.entries(form).forEach(([key, value]) => {
        if (value) payload.append(key, value)
      })
      images.forEach((image) => payload.append('images', image))
      await serviceService.create(payload)
      setForm(emptyForm)
      setImages([])
      setShowForm(false)
      setToast('Your service is now live.')
      reload()
      reloadMine()
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Unable to publish this service.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <DashboardLayout
      role={isEmployer ? 'employer' : 'worker'}
      title="Services"
      subtitle="Local professional services offered by verified workers."
    >
      <Toast message={toast} onClose={() => setToast('')} />

      <PageHeader
        eyebrow="Marketplace"
        title={isEmployer ? 'Browse services' : 'Services marketplace'}
        description={
          isEmployer
            ? 'Find a provider, then send a booking request from their card.'
            : 'Offer your skills and see what other providers are listing.'
        }
        actions={
          !isEmployer && (
            <Button onClick={() => setShowForm((value) => !value)}>
              {showForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              {showForm ? 'Close form' : 'Publish a service'}
            </Button>
          )
        }
      />

      {error && (
        <div className="mb-5 flex items-center gap-3 rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <AlertCircle className="h-5 w-5 shrink-0" />
          {error}
        </div>
      )}

      {showForm && !isEmployer && (
        <form onSubmit={submitService} className="card mb-6 p-5 sm:p-6 animate-fade-up">
          <div className="mb-5">
            <h2 className="font-display text-lg font-bold text-navy-900">Publish a service</h2>
            <p className="mt-1 text-xs text-slate-400">
              Service Name, Description, Category, Pricing, Location, Images, Availability and Provider.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <InputField label="Service Name" name="title" required value={form.title} onChange={updateForm} placeholder="e.g. Residential wiring" />
            <SelectField
              label="Category"
              name="category"
              required
              options={categories.map((item) => ({ value: item.id, label: item.name }))}
              value={form.category}
              onChange={updateForm}
              placeholder="Select a category"
            />
            <InputField
              label="Description"
              name="description"
              multiline
              rows={3}
              value={form.description}
              onChange={updateForm}
              placeholder="Describe what is included"
              className="sm:col-span-2"
            />
            <InputField label="Pricing" name="price" type="number" min="1" step="0.01" required value={form.price} onChange={updateForm} placeholder="750" />
            <SelectField label="Pricing Type" name="pricing_type" options={PRICING_TYPES} value={form.pricing_type} onChange={updateForm} />
            <InputField label="City" name="city" required value={form.city} onChange={updateForm} placeholder="Bengaluru" />
            <InputField label="State" name="state" value={form.state} onChange={updateForm} placeholder="Karnataka" />
            <InputField label="Area" name="area" value={form.area} onChange={updateForm} placeholder="Jayanagar" />
            <InputField label="PIN code" name="pin_code" required maxLength={6} value={form.pin_code} onChange={updateForm} placeholder="560011" />
            <SelectField label="Availability" name="availability" options={AVAILABILITY} value={form.availability} onChange={updateForm} />
            <div className="sm:col-span-2">
              <label htmlFor="service-images" className="field-label">Images</label>
              <input
                id="service-images"
                type="file"
                accept="image/*"
                multiple
                onChange={(event) => setImages(Array.from(event.target.files || []))}
                className="field-control"
              />
              <p className="mt-1.5 text-xs text-slate-400">Stored with Django media storage. Optional.</p>
            </div>
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            <Button type="submit" disabled={busy}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
              Publish service
            </Button>
            <Button type="button" variant="ghost" onClick={() => setShowForm(false)}>
              Cancel
            </Button>
          </div>
        </form>
      )}

      <div className="space-y-6 animate-fade-up">
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard label="Services listed" value={services.length} icon={Sparkles} tone="teal" />
          <StatCard label="Categories" value={categories.length || 10} icon={CheckCircle2} tone="navy" />
          <StatCard label={isEmployer ? 'Request a booking' : 'Your listings'} value={isEmployer ? services.length : myServices.length} icon={Search} tone="amber" />
        </div>

        <SectionCard
          title="Find a service"
          description="Filter by keyword, category, city or availability."
          action={
            <button
              type="button"
              onClick={reload}
              className="rounded-xl px-2 py-2 text-xs font-bold text-teal-700 hover:bg-teal-50"
            >
              Refresh
            </button>
          }
        >
          <div className="mb-5 grid gap-3 sm:grid-cols-4">
            <InputField name="query" placeholder="Search services" value={query} onChange={(event) => setQuery(event.target.value)} icon={Search} />
            <SelectField
              name="category"
              options={categories.map((item) => ({ value: item.name, label: item.name }))}
              placeholder="All categories"
              value={category}
              onChange={(event) => setCategory(event.target.value)}
            />
            <InputField name="city" placeholder="City" value={city} onChange={(event) => setCity(event.target.value)} />
            <SelectField
              name="availability"
              options={AVAILABILITY}
              placeholder="Any availability"
              value={availability}
              onChange={(event) => setAvailability(event.target.value)}
            />
          </div>

          {loading ? (
            <LoadingState label="Loading services…" />
          ) : listError ? (
            <div className="flex items-center gap-3 rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              <AlertCircle className="h-5 w-5 shrink-0" />
              {listError}
            </div>
          ) : services.length === 0 ? (
            <EmptyState title="No services found" description="Try a different search, category or city." />
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {services.map((service) => (
                <ServiceCard
                  key={service.id}
                  service={service}
                  onRequest={isEmployer ? requestBooking : undefined}
                  actionLabel="Request booking"
                />
              ))}
            </div>
          )}
        </SectionCard>

        {!isEmployer && (
          <SectionCard title="My published services" description="Listings you have published on Servana.">
            {myServices.length === 0 ? (
              <EmptyState
                title="No services published yet"
                description="Publish your first service using the form above."
              />
            ) : (
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {myServices.map((service) => (
                  <ServiceCard key={service.id} service={service} showActions={false} />
                ))}
              </div>
            )}
          </SectionCard>
        )}
      </div>
    </DashboardLayout>
  )
}
