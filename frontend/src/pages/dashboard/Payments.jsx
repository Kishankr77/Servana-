import { useEffect, useState } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  CreditCard,
  Loader2,
  ReceiptText,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react'

import DashboardLayout from '../../components/DashboardLayout'
import Button from '../../components/Button'
import InputField from '../../components/InputField'
import SelectField from '../../components/SelectField'
import { PageHeader, SectionCard, StatCard, StatusPill } from '../../components/DashboardParts'
import { EmptyState } from '../../components/StateViews'
import Toast from '../../components/Toast'
import { useAuth } from '../../context/AuthContext'
import useApiList from '../../hooks/useApiList'
import { bookingService, getApiErrorMessage, paymentService } from '../../services/api'
import { displayStatus, formatAmount, formatDate, formatRelative } from '../../utils/format'

export default function Payments({ role = 'worker' }) {
  const { user } = useAuth()
  const isEmployer = user?.role === 'EMPLOYER' || role === 'employer'
  const dashboardRole = isEmployer ? 'employer' : 'worker'
  const [gateway, setGateway] = useState(null)
  const [busyId, setBusyId] = useState(null)
  const [toast, setToast] = useState('')
  const [error, setError] = useState('')
  const [verifyPayment, setVerifyPayment] = useState('')
  const [verifyFields, setVerifyFields] = useState({
    razorpay_order_id: '',
    razorpay_payment_id: '',
    razorpay_signature: '',
  })

  const {
    items: payments,
    setItems,
    loading,
    error: listError,
    reload,
  } = useApiList(() => paymentService.history(), [], 'Unable to load payment history.')

  const { items: bookings, reload: reloadBookings } = useApiList(
    () => bookingService.list(),
    [],
    'Unable to load bookings.',
  )

  useEffect(() => {
    let active = true
    paymentService
      .gatewayStatus()
      .then((status) => {
        if (active) setGateway(status)
      })
      .catch((requestError) => {
        if (active) setError(getApiErrorMessage(requestError, 'Unable to load gateway status.'))
      })
    return () => {
      active = false
    }
  }, [])

  const createOrder = async (booking) => {
    setBusyId(booking.id)
    setError('')
    try {
      const result = await paymentService.createOrder(booking.id)
      setToast(result?.order?.message || 'Payment order draft ready.')
      setItems((current) =>
        current.some((item) => item.id === result.payment?.id)
          ? current
          : [result.payment, ...current],
      )
      reload()
      reloadBookings()
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Unable to create a payment order.'))
    } finally {
      setBusyId(null)
    }
  }

  const verify = async (event) => {
    event.preventDefault()
    setBusyId('verify')
    setError('')
    try {
      const result = await paymentService.verify({ payment: verifyPayment, ...verifyFields })
      setToast(result.message || 'Gateway callback checked.')
      setVerifyPayment('')
      setVerifyFields({ razorpay_order_id: '', razorpay_payment_id: '', razorpay_signature: '' })
      reload()
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Unable to verify this payment.'))
    } finally {
      setBusyId(null)
    }
  }

  const unpaidBookings = bookings.filter(
    (booking) =>
      booking.status !== 'CANCELLED' &&
      Number(booking.agreed_amount) > 0 &&
      !payments.some((payment) => payment.booking === booking.id),
  )
  const paidTotal = payments
    .filter((payment) => payment.status === 'PAID')
    .reduce((total, payment) => total + (Number(payment.amount) || 0), 0)

  return (
    <DashboardLayout
      role={dashboardRole}
      title="Payments"
      subtitle="Payment records, transaction history and Razorpay readiness."
    >
      <Toast message={toast} onClose={() => setToast('')} />

      <PageHeader
        eyebrow="Payments"
        title="Payment history"
        description="Real transactions are only confirmed by the payment gateway."
        actions={
          <Button variant="outline" size="sm" onClick={() => { reload(); reloadBookings() }}>
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </Button>
        }
      />

      {error && (
        <div className="mb-5 flex items-center gap-3 rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <AlertCircle className="h-5 w-5 shrink-0" />
          {error}
        </div>
      )}

      {gateway?.test_mode && (
        <div className="mb-6 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-4 text-sm text-amber-800">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="font-bold">TEST MODE — no real payments are taken</p>
            <p className="mt-1 text-xs leading-5">
              {gateway.message} Order drafts are labelled <strong>TEST_MODE</strong> and verification never marks a
              payment successful. Add Razorpay credentials and set <code>RAZORPAY_MODE=LIVE</code> to enable real payments.
            </p>
          </div>
        </div>
      )}

      <div className="space-y-6 animate-fade-up">
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard label="Payment records" value={payments.length} icon={CreditCard} tone="teal" />
          <StatCard label="Confirmed paid" value={formatAmount(paidTotal)} icon={CheckCircle2} tone="navy" />
          <StatCard
            label="Gateway mode"
            value={gateway?.mode || '—'}
            icon={ShieldAlert}
            tone={gateway?.test_mode ? 'amber' : 'violet'}
          />
        </div>

        <SectionCard
          title="Payment records"
          description="Booking reference, status and transaction history."
        >
          {loading ? (
            <div className="flex items-center gap-2 py-8 text-xs font-semibold text-slate-400">
              <Loader2 className="h-4 w-4 animate-spin text-teal-600" />
              Loading payment history…
            </div>
          ) : listError ? (
            <div className="flex items-center gap-3 rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              <AlertCircle className="h-5 w-5 shrink-0" />
              {listError}
            </div>
          ) : payments.length === 0 ? (
            <EmptyState title="No payment records" description="Create an order for a booking below." />
          ) : (
            <div className="space-y-3">
              {payments.map((payment) => (
                <article key={payment.id} className="rounded-xl border border-slate-100 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-display text-[15px] font-bold text-navy-900">
                        {payment.booking_title || `Booking #${payment.booking}`}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        {payment.reference} · {formatDate(payment.created_at)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusPill status={displayStatus(payment.status)} />
                      <span className="pill bg-slate-100 text-slate-500">{payment.mode} MODE</span>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-400">
                    <span className="font-semibold text-navy-800">{formatAmount(payment.amount, payment.currency)}</span>
                    <span>{isEmployer ? `To ${payment.worker_name}` : `From ${payment.employer_name}`}</span>
                    {payment.transaction_id && <span>Ref: {payment.transaction_id}</span>}
                    <span>{formatRelative(payment.updated_at)}</span>
                  </div>
                  {payment.failure_reason && (
                    <p className="mt-2 text-xs text-rose-600">{payment.failure_reason}</p>
                  )}
                  <div className="mt-4 border-t border-slate-100 pt-3">
                    <p className="mb-2 flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      <ReceiptText className="h-3.5 w-3.5" />
                      Transactions
                    </p>
                    {payment.transactions?.length ? (
                      <div className="space-y-2">
                        {payment.transactions.map((transaction) => (
                          <div key={transaction.id} className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                            <span className="font-semibold text-navy-800">{transaction.event}</span>
                            <span>{transaction.note || displayStatus(transaction.status)}</span>
                            <span>{formatRelative(transaction.created_at)}</span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[11px] text-slate-400">No transactions recorded yet.</p>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </SectionCard>

        {isEmployer && (
          <SectionCard
            title="Bookings without a payment"
            description="Create a gateway order draft for a booking reference."
          >
            {unpaidBookings.length === 0 ? (
              <EmptyState title="Nothing to pay for" description="Every booking already has a payment record." />
            ) : (
              <div className="space-y-3">
                {unpaidBookings.map((booking) => (
                  <div key={booking.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 p-3.5">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-navy-900">
                        {booking.title || booking.service_title || 'Booking'}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {booking.worker_name || 'Worker'} · {formatAmount(booking.agreed_amount)} · {displayStatus(booking.status)}
                      </p>
                    </div>
                    <Button size="sm" variant="outline" disabled={busyId === booking.id} onClick={() => createOrder(booking)}>
                      {busyId === booking.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CreditCard className="h-3.5 w-3.5" />}
                      Create order
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </SectionCard>
        )}

        {isEmployer && gateway && !gateway.test_mode && (
          <SectionCard
            title="Verify a gateway callback"
            description="Only available when live Razorpay credentials are configured."
          >
            <form onSubmit={verify} className="grid gap-3 sm:grid-cols-2">
              <SelectField
                name="verify-payment"
                label="Payment"
                options={payments.map((item) => ({ value: item.id, label: `${item.reference} — ${item.booking_title}` }))}
                placeholder="Select a payment"
                value={verifyPayment}
                onChange={(event) => setVerifyPayment(event.target.value)}
              />
              <InputField name="razorpay_order_id" label="Razorpay order ID" value={verifyFields.razorpay_order_id} onChange={(event) => setVerifyFields((current) => ({ ...current, razorpay_order_id: event.target.value }))} />
              <InputField name="razorpay_payment_id" label="Razorpay payment ID" value={verifyFields.razorpay_payment_id} onChange={(event) => setVerifyFields((current) => ({ ...current, razorpay_payment_id: event.target.value }))} />
              <InputField name="razorpay_signature" label="Razorpay signature" value={verifyFields.razorpay_signature} onChange={(event) => setVerifyFields((current) => ({ ...current, razorpay_signature: event.target.value }))} />
              <div className="sm:col-span-2">
                <Button type="submit" disabled={!verifyPayment || busyId === 'verify'}>
                  {busyId === 'verify' ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                  Verify payment
                </Button>
              </div>
            </form>
          </SectionCard>
        )}
      </div>
    </DashboardLayout>
  )
}
