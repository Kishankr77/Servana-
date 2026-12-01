import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  Bell,
  Check,
  CheckCircle2,
  Clock3,
  CreditCard,
  Loader2,
  MessageSquare,
  Star,
} from 'lucide-react'

import Button from './Button'
import SelectField from './SelectField'
import { SectionCard, StatCard } from './DashboardParts'
import { EmptyState, LoadingState } from './StateViews'
import useApiList from '../hooks/useApiList'
import { getApiErrorMessage, notificationService } from '../services/api'
import { formatRelative } from '../utils/format'

const CATEGORY_LABELS = {
  GENERAL: 'General',
  APPLICATION: 'New Applications',
  HIRING: 'Hiring Requests',
  BOOKING: 'Booking Updates',
  PAYMENT: 'Payment Updates',
  RENTAL: 'Rental Updates',
  REVIEW: 'Review',
  MESSAGE: 'Message',
}

const categoryIcons = {
  APPLICATION: Bell,
  HIRING: Clock3,
  BOOKING: CheckCircle2,
  PAYMENT: CreditCard,
  RENTAL: CheckCircle2,
  REVIEW: Star,
  MESSAGE: MessageSquare,
}

function categoryLabel(notification) {
  const title = String(notification.title || '')
  if (/accepted/i.test(title)) return 'Accepted Requests'
  if (/rejected|declined/i.test(title)) return 'Rejected Requests'
  if (/application update|application.*status/i.test(title)) return 'Application Updates'
  return CATEGORY_LABELS[notification.category] || notification.category || 'General'
}

export default function NotificationPanel({ showStats = true }) {
  const [filter, setFilter] = useState('')
  const [toast, setToast] = useState('')
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState(null)
  const [markingAll, setMarkingAll] = useState(false)
  const [liveUnread, setLiveUnread] = useState(0)

  const {
    items: notifications,
    setItems,
    loading,
    error: listError,
    reload,
  } = useApiList(() => notificationService.list(), [], 'Unable to load notifications.')

  useEffect(() => {
    let active = true
    notificationService
      .unreadCount()
      .then((count) => {
        if (active) setLiveUnread(count)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [notifications])

  const markRead = async (notification) => {
    if (notification.is_read) return
    setBusyId(notification.id)
    setError('')
    try {
      const updated = await notificationService.markRead(notification.id)
      setItems((current) =>
        current.map((item) =>
          item.id === notification.id ? { ...item, ...updated, is_read: true } : item,
        ),
      )
      setLiveUnread((count) => Math.max(0, count - 1))
      window.dispatchEvent(new Event('servana:notifications-changed'))
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Unable to mark this notification as read.'))
    } finally {
      setBusyId(null)
    }
  }

  const markAllRead = async () => {
    setMarkingAll(true)
    setError('')
    try {
      await notificationService.markAllRead()
      setItems((current) => current.map((item) => ({ ...item, is_read: true })))
      setLiveUnread(0)
      window.dispatchEvent(new Event('servana:notifications-changed'))
      setToast('All notifications marked as read.')
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Unable to mark every notification as read.'))
    } finally {
      setMarkingAll(false)
    }
  }

  const unreadCount = Math.max(
    liveUnread,
    notifications.filter((item) => !item.is_read).length,
  )
  const visible = notifications.filter((item) => {
    if (filter === 'unread') return !item.is_read
    if (filter === 'read') return item.is_read
    return true
  })

  if (loading) return <LoadingState label="Loading notifications…" />

  if (listError) {
    return (
      <div className="card flex items-center gap-3 border-rose-100 bg-rose-50 p-5 text-sm text-rose-700">
        <AlertCircle className="h-5 w-5 shrink-0" />
        {listError}
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-fade-up">
      {toast && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-teal-100 bg-teal-50 px-4 py-3 text-sm font-semibold text-teal-800">
          {toast}
          <button type="button" onClick={() => setToast('')} className="text-xs font-bold hover:underline">
            Dismiss
          </button>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-3 rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <AlertCircle className="h-5 w-5 shrink-0" />
          {error}
        </div>
      )}

      {showStats && (
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard label="Total" value={notifications.length} icon={Bell} tone="navy" />
          <StatCard label="Unread" value={unreadCount} icon={Bell} tone="amber" />
          <StatCard
            label="Read"
            value={Math.max(0, notifications.length - unreadCount)}
            icon={CheckCircle2}
            tone="teal"
          />
        </div>
      )}

      <SectionCard
        title="Your feed"
        description="New applications, hiring, booking, payment and message updates appear here."
        action={
          <div className="flex items-center gap-2">
            <SelectField
              name="notification-filter"
              options={[
                { value: 'unread', label: 'Unread only' },
                { value: 'read', label: 'Read only' },
              ]}
              placeholder="All notifications"
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
              className="w-44"
            />
            <Button
              variant="outline"
              size="sm"
              onClick={markAllRead}
              disabled={unreadCount === 0 || markingAll}
            >
              {markingAll ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
              Mark all read
            </Button>
            <button
              type="button"
              onClick={reload}
              className="rounded-xl px-2 py-2 text-xs font-bold text-teal-700 hover:bg-teal-50"
            >
              Refresh
            </button>
          </div>
        }
      >
        {visible.length === 0 ? (
          <EmptyState
            title={notifications.length === 0 ? 'No notifications yet' : 'Nothing in this filter'}
            description="Activity such as new applications, offers and booking updates will show up here."
          />
        ) : (
          <div className="space-y-3">
            {visible.map((notification) => {
              const Icon = categoryIcons[notification.category] || Bell
              return (
                <article
                  key={notification.id}
                  className={`rounded-xl border p-4 transition ${
                    notification.is_read ? 'border-slate-100 bg-white' : 'border-teal-100 bg-teal-50/40'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-3">
                      <span
                        className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                          notification.is_read ? 'bg-slate-100 text-slate-400' : 'bg-teal-100 text-teal-700'
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-bold text-navy-900">
                            {notification.title || 'Update'}
                          </p>
                          <span className="pill bg-slate-100 text-slate-500">
                            {categoryLabel(notification)}
                          </span>
                        </div>
                        <p className="mt-1 text-[13px] leading-6 text-slate-600">{notification.message}</p>
                        <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
                          <span>{formatRelative(notification.created_at)}</span>
                          {notification.link && (
                            <Link
                              to={notification.link}
                              onClick={() => !notification.is_read && markRead(notification)}
                              className="font-bold text-teal-700 hover:underline"
                            >
                              Open details →
                            </Link>
                          )}
                        </div>
                      </div>
                    </div>
                    {!notification.is_read && (
                      <button
                        type="button"
                        disabled={busyId === notification.id}
                        onClick={() => markRead(notification)}
                        className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 text-[11px] font-bold text-teal-700 ring-1 ring-teal-100 transition hover:bg-teal-50 disabled:opacity-50"
                      >
                        {busyId === notification.id ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <Check className="h-3 w-3" />
                        )}
                        Mark read
                      </button>
                    )}
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </SectionCard>
    </div>
  )
}
