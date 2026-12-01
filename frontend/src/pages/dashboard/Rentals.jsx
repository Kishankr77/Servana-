import { useEffect, useState } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Package,
  Plus,
  Search,
  X,
} from 'lucide-react'

import DashboardLayout from '../../components/DashboardLayout'
import Button from '../../components/Button'
import InputField from '../../components/InputField'
import SelectField from '../../components/SelectField'
import { RentalCard, RentalRequestCard } from '../../components/RentalCard'
import Toast from '../../components/Toast'
import { PageHeader, SectionCard, StatCard } from '../../components/DashboardParts'
import { EmptyState, LoadingState } from '../../components/StateViews'
import { useAuth } from '../../context/AuthContext'
import useApiList from '../../hooks/useApiList'
import { getApiErrorMessage, rentalService } from '../../services/api'

const RENTAL_CATEGORIES = [
  'Construction Equipment',
  'Tools',
  'Machinery',
  'Event Equipment',
  'Other Rental Items',
]
const PRICING_PERIODS = ['Per hour', 'Per day', 'Per week', 'Per month', 'Project']
const AVAILABILITY = ['Available now', 'Within a week', 'Weekends only', 'Evenings only', 'Flexible']

const emptyListing = {
  title: '',
  description: '',
  category: 'Tools',
  price: '',
  pricing_period: 'Per day',
  city: '',
  state: '',
  area: '',
  pin_code: '',
  availability: 'Available now',
  available_from: '',
  available_to: '',
}

const emptyRequest = {
  listing: '',
  start_date: '',
  end_date: '',
  quantity: 1,
  message: '',
}

export default function Rentals({ role = 'worker' }) {
  const { user } = useAuth()
  const dashboardRole = user?.role === 'EMPLOYER' || role === 'employer' ? 'employer' : 'worker'
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const [city, setCity] = useState('')
  const [showListingForm, setShowListingForm] = useState(false)
  const [listingForm, setListingForm] = useState(emptyListing)
  const [listingImages, setListingImages] = useState([])
  const [requestForm, setRequestForm] = useState(null)
  const [busy, setBusy] = useState(false)
  const [toast, setToast] = useState('')
  const [error, setError] = useState('')

  const params = { q: query, category, city }
  Object.keys(params).forEach((key) => {
    if (!params[key]) delete params[key]
  })

  const {
    items: rentals,
    loading,
    error: listError,
    reload,
  } = useApiList(() => rentalService.list(params), [query, category, city], 'Unable to load rentals.')

  const { items: myListings, reload: reloadMine } = useApiList(
    () => rentalService.list({ mine: 1, include_inactive: 1 }),
    [],
    'Unable to load your rentals.',
  )
  const { items: requestsMade, reload: reloadMade } = useApiList(
    () => rentalService.requests({ role: 'made' }),
    [],
    'Unable to load your rental requests.',
  )
  const { items: requestsReceived, reload: reloadReceived } = useApiList(
    () => rentalService.requests({ role: 'received' }),
    [],
    'Unable to load incoming rental requests.',
  )

  useEffect(() => {
    if (dashboardRole === 'employer') reloadReceived()
  }, [dashboardRole, reloadReceived])

  const updateListing = (event) => {
    setListingForm((current) => ({ ...current, [event.target.name]: event.target.value }))
  }

  const updateRequest = (event) => {
    setRequestForm((current) => ({ ...current, [event.target.name]: event.target.value }))
  }

  const submitListing = async (event) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      const payload = new FormData()
      Object.entries(listingForm).forEach(([key, value]) => {
        if (value) payload.append(key, value)
      })
      listingImages.forEach((image) => payload.append('images', image))
      await rentalService.create(payload)
      setListingForm(emptyListing)
      setListingImages([])
      setShowListingForm(false)
      setToast('Your rental item is now listed.')
      reload()
      reloadMine()
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Unable to publish this rental item.'))
    } finally {
      setBusy(false)
    }
  }

  const openRequest = (rental) => {
    setRequestForm({ ...emptyRequest, listing: rental.id })
    setError('')
  }

  const submitRequest = async (event) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      await rentalService.createRequest(requestForm)
      setRequestForm(null)
      setToast('Rental request sent to the owner.')
      reloadMade()
      reloadReceived()
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Unable to send this rental request.'))
    } finally {
      setBusy(false)
    }
  }

  const changeRequestStatus = async (request, status) => {
    setBusy(true)
    setError('')
    try {
      await rentalService.updateRequest(request.id, { status })
      setToast(`Rental request marked ${status.toLowerCase()}.`)
      reloadMade()
      reloadReceived()
      reload()
      reloadMine()
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Unable to update this rental request.'))
    } finally {
      setBusy(false)
    }
  }

  const withdrawRequest = async (request) => {
    setBusy(true)
    setError('')
    try {
      await rentalService.removeRequest(request.id)
      setToast('Rental request withdrawn.')
      reloadMade()
      reloadReceived()
      reload()
      reloadMine()
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Unable to withdraw this rental request.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <DashboardLayout
      role={dashboardRole}
      title="Rentals"
      subtitle="Tools, equipment and event items from local owners."
    >
      <Toast message={toast} onClose={() => setToast('')} />

      <PageHeader
        eyebrow="Marketplace"
        title="Equipment rentals"
        description="Browse nearby items, send a request, or list something you own."
        actions={
          <Button onClick={() => setShowListingForm((value) => !value)}>
            {showListingForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            {showListingForm ? 'Close form' : 'List an item'}
          </Button>
        }
      />

      {error && (
        <div className="mb-5 flex items-center gap-3 rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <AlertCircle className="h-5 w-5 shrink-0" />
          {error}
        </div>
      )}

      {showListingForm && (
        <form onSubmit={submitListing} className="card mb-6 p-5 sm:p-6 animate-fade-up">
          <div className="mb-5">
            <h2 className="font-display text-lg font-bold text-navy-900">List a rental item</h2>
            <p className="mt-1 text-xs text-slate-400">
              Item Name, Description, Category, Price, Pricing Period, Location, Images, Availability and Owner.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <InputField label="Item Name" name="title" required value={listingForm.title} onChange={updateListing} placeholder="e.g. Rotary hammer drill" />
            <SelectField label="Category" name="category" options={RENTAL_CATEGORIES} value={listingForm.category} onChange={updateListing} />
            <InputField
              label="Description"
              name="description"
              multiline
              rows={3}
              value={listingForm.description}
              onChange={updateListing}
              className="sm:col-span-2"
              placeholder="Condition, accessories and pickup details"
            />
            <InputField label="Price" name="price" type="number" min="1" step="0.01" required value={listingForm.price} onChange={updateListing} placeholder="350" />
            <SelectField label="Pricing Period" name="pricing_period" options={PRICING_PERIODS} value={listingForm.pricing_period} onChange={updateListing} />
            <InputField label="City" name="city" required value={listingForm.city} onChange={updateListing} placeholder="Bengaluru" />
            <InputField label="State" name="state" value={listingForm.state} onChange={updateListing} placeholder="Karnataka" />
            <InputField label="Area" name="area" value={listingForm.area} onChange={updateListing} placeholder="Jayanagar" />
            <InputField label="PIN code" name="pin_code" required maxLength={6} value={listingForm.pin_code} onChange={updateListing} placeholder="560011" />
            <SelectField label="Availability" name="availability" options={AVAILABILITY} value={listingForm.availability} onChange={updateListing} />
            <InputField label="Available from" name="available_from" type="date" value={listingForm.available_from} onChange={updateListing} />
            <InputField label="Available to" name="available_to" type="date" value={listingForm.available_to} onChange={updateListing} />
            <div className="sm:col-span-2">
              <label htmlFor="rental-images" className="field-label">Images</label>
              <input
                id="rental-images"
                type="file"
                accept="image/*"
                multiple
                onChange={(event) => setListingImages(Array.from(event.target.files || []))}
                className="field-control"
              />
              <p className="mt-1.5 text-xs text-slate-400">Stored with Django media storage. Optional.</p>
            </div>
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            <Button type="submit" disabled={busy}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
              Publish listing
            </Button>
            <Button type="button" variant="ghost" onClick={() => setShowListingForm(false)}>
              Cancel
            </Button>
          </div>
        </form>
      )}

      {requestForm && (
        <form onSubmit={submitRequest} className="card mb-6 p-5 sm:p-6 animate-fade-up">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-navy-900">Send a rental request</h2>
              <p className="mt-1 text-xs text-slate-400">The owner will see your dates and quoted amount.</p>
            </div>
            <button type="button" onClick={() => setRequestForm(null)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100" aria-label="Close rental request">
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <InputField label="Start date" name="start_date" type="date" required value={requestForm.start_date} onChange={updateRequest} />
            <InputField label="End date" name="end_date" type="date" required value={requestForm.end_date} onChange={updateRequest} />
            <InputField label="Quantity" name="quantity" type="number" min="1" value={requestForm.quantity} onChange={updateRequest} />
            <InputField
              label="Message"
              name="message"
              multiline
              rows={2}
              value={requestForm.message}
              onChange={updateRequest}
              placeholder="Why do you need this item?"
              className="sm:col-span-2"
            />
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            <Button type="submit" disabled={busy}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
              Send request
            </Button>
            <Button type="button" variant="ghost" onClick={() => setRequestForm(null)}>
              Cancel
            </Button>
          </div>
        </form>
      )}

      <div className="space-y-6 animate-fade-up">
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard label="Available items" value={rentals.length} icon={Package} tone="teal" />
          <StatCard label="My listings" value={myListings.length} icon={CheckCircle2} tone="navy" />
          <StatCard label="Requests made" value={requestsMade.length} icon={Search} tone="amber" />
        </div>

        <SectionCard
          title="Browse rentals"
          description="Search tools, machinery and event equipment near you."
          action={
            <button type="button" onClick={reload} className="rounded-xl px-2 py-2 text-xs font-bold text-teal-700 hover:bg-teal-50">
              Refresh
            </button>
          }
        >
          <div className="mb-5 grid gap-3 sm:grid-cols-3">
            <InputField name="query" placeholder="Search items" value={query} onChange={(event) => setQuery(event.target.value)} icon={Search} />
            <SelectField name="category" options={RENTAL_CATEGORIES} placeholder="All categories" value={category} onChange={(event) => setCategory(event.target.value)} />
            <InputField name="city" placeholder="City" value={city} onChange={(event) => setCity(event.target.value)} />
          </div>

          {loading ? (
            <LoadingState label="Loading rentals…" />
          ) : listError ? (
            <div className="flex items-center gap-3 rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              <AlertCircle className="h-5 w-5 shrink-0" />
              {listError}
            </div>
          ) : rentals.length === 0 ? (
            <EmptyState title="No rental items found" description="Try another keyword, category or city." />
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {rentals.map((rental) => (
                <RentalCard
                  key={rental.id}
                  rental={rental}
                  onRequest={openRequest}
                  showActions={
                    String(rental.provider || rental.owner || '') !== String(user?.id || '')
                  }
                />
              ))}
            </div>
          )}
        </SectionCard>

        <div className="grid gap-6 xl:grid-cols-2">
          <SectionCard title="My listings" description="Items you have listed for rent.">
            {myListings.length === 0 ? (
              <EmptyState title="No listings yet" description="List an item above to start receiving requests." />
            ) : (
              <div className="space-y-3">
                {myListings.map((rental) => (
                  <div key={rental.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 p-3.5">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-navy-900">{rental.item_name || rental.title}</p>
                      <p className="text-[11px] text-slate-400">{rental.category} · {rental.status}</p>
                    </div>
                    <Button variant="outline" size="sm" onClick={reloadMine}>Refresh</Button>
                  </div>
                ))}
              </div>
            )}
          </SectionCard>

          <SectionCard title="Rental requests" description="Requests you have sent and received.">
            {requestsMade.length === 0 && requestsReceived.length === 0 ? (
              <EmptyState title="No rental requests yet" description="Request an item above or wait for a response to your listing." />
            ) : (
              <div className="space-y-4">
                {requestsReceived.length > 0 && (
                  <div>
                    <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">Received</p>
                    <div className="space-y-3">
                      {requestsReceived.map((request) => (
                        <RentalRequestCard key={`in-${request.id}`} request={request} perspective="received" busy={busy} onStatus={changeRequestStatus} />
                      ))}
                    </div>
                  </div>
                )}
                {requestsMade.length > 0 && (
                  <div>
                    <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">Sent</p>
                    <div className="space-y-3">
                      {requestsMade.map((request) => (
                        <RentalRequestCard key={`out-${request.id}`} request={request} perspective="made" busy={busy} onWithdraw={withdrawRequest} />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </SectionCard>
        </div>
      </div>
    </DashboardLayout>
  )
}
