import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  AlertCircle,
  ArrowLeft,
  Loader2,
  MessageSquare,
  Plus,
  Send,
  UserRound,
} from 'lucide-react'

import Button from './Button'
import InputField from './InputField'
import SelectField from './SelectField'
import { LoadingState } from './StateViews'
import { useAuth } from '../context/AuthContext'
import {
  bookingService,
  getApiErrorMessage,
  hiringService,
  jobsService,
  messagingService,
  rentalService,
} from '../services/api'
import { formatRelative } from '../utils/format'

export default function MessagingPanel() {
  const { user } = useAuth()
  const isEmployer = user?.role === 'EMPLOYER'
  const [conversations, setConversations] = useState([])
  const [selectedId, setSelectedId] = useState(null)
  const [messages, setMessages] = useState([])
  const [body, setBody] = useState('')
  const [loading, setLoading] = useState(true)
  const [threadLoading, setThreadLoading] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [unreadCount, setUnreadCount] = useState(0)
  const [showStart, setShowStart] = useState(false)
  const [candidates, setCandidates] = useState([])
  const [candidateId, setCandidateId] = useState('')
  const [loadingCandidates, setLoadingCandidates] = useState(false)

  const loadUnread = useCallback(() => {
    messagingService
      .unreadCount()
      .then((count) => setUnreadCount(count))
      .catch(() => {})
  }, [])

  useEffect(() => {
    let active = true
    setLoading(true)
    messagingService
      .conversations()
      .then((items) => {
        if (!active) return
        setConversations(items)
        setSelectedId((current) => current || items[0]?.id || null)
      })
      .catch((requestError) => {
        if (active) setError(getApiErrorMessage(requestError, 'Unable to load conversations.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    loadUnread()
    return () => {
      active = false
    }
  }, [loadUnread])

  const selected = useMemo(
    () => conversations.find((item) => item.id === selectedId) || null,
    [conversations, selectedId],
  )

  useEffect(() => {
    if (!selectedId) {
      setMessages([])
      return
    }
    let active = true
    setThreadLoading(true)
    messagingService
      .messages(selectedId)
      .then(async (items) => {
        if (!active) return
        setMessages(items)
        const incomingUnread = items.filter((item) => !item.is_read && item.sender !== user?.id)
        await Promise.all(
          incomingUnread.map(async (item) => {
            try {
              const updated = await messagingService.markRead(item.id)
              if (active) {
                setMessages((current) =>
                  current.map((message) => (message.id === item.id ? { ...message, ...updated } : message)),
                )
              }
            } catch {
              // Keep the thread readable even if a read receipt fails.
            }
          }),
        )
        if (active) loadUnread()
      })
      .catch((requestError) => {
        if (active) setError(getApiErrorMessage(requestError, 'Unable to load this conversation.'))
      })
      .finally(() => {
        if (active) setThreadLoading(false)
      })
    return () => {
      active = false
    }
  }, [selectedId, user?.id, loadUnread])

  const openStart = async () => {
    setShowStart(true)
    setError('')
    setCandidateId('')
    setLoadingCandidates(true)
    try {
      if (isEmployer) {
        // Only show contacts the backend will actually authorize: people who
        // applied, received a hiring request, have a booking, or used a rental.
        const [applications, requests, bookings, rentals] = await Promise.all([
          jobsService.applications(),
          hiringService.list(),
          bookingService.list(),
          rentalService.requests(),
        ])
        const seen = new Set()
        const items = []
        const addWorker = (item, detail) => {
          const id = item.worker_id || item.worker || item.customer
          if (!id || seen.has(String(id))) return
          seen.add(String(id))
          items.push({
            id,
            name: item.worker_name || item.customer_name || 'Worker',
            detail: detail || 'Existing interaction',
          })
        }
        applications.forEach((item) => {
          if (!item.employer_id || String(item.employer_id) === String(user?.id)) {
            addWorker(item, item.job_title || 'Job application')
          }
        })
        requests.forEach((item) => {
          if (!item.employer || String(item.employer) === String(user?.id)) {
            addWorker(item, item.work_title || 'Hiring request')
          }
        })
        bookings.forEach((item) => {
          if (!item.employer || String(item.employer) === String(user?.id)) {
            addWorker(item, item.service_title || item.title || 'Booking')
          }
        })
        rentals.forEach((item) => {
          if (String(item.owner) === String(user?.id)) {
            addWorker(item, item.listing_title || 'Rental request')
          }
        })
        setCandidates(items)
      } else {
        const [applications, requests, bookings, rentals] = await Promise.all([
          jobsService.applications(),
          hiringService.list(),
          bookingService.list(),
          rentalService.requests(),
        ])
        const seen = new Set()
        const items = []
        applications.forEach((item) => {
          const id = item.employer_id || item.employer
          if (id && !seen.has(id)) {
            seen.add(id)
            items.push({ id, name: item.employer_name || 'Employer', detail: item.job_title || 'Application' })
          }
        })
        requests.forEach((item) => {
          const id = item.employer
          if (id && !seen.has(id)) {
            seen.add(id)
            items.push({ id, name: item.employer_name || 'Employer', detail: item.work_title || 'Hiring request' })
          }
        })
        bookings.forEach((item) => {
          const id = item.employer || item.employer_id
          if (id && !seen.has(String(id))) {
            seen.add(String(id))
            items.push({
              id,
              name: item.employer_name || 'Employer',
              detail: item.service_title || item.title || 'Booking',
            })
          }
        })
        rentals.forEach((item) => {
          const id = String(item.customer) === String(user?.id) ? item.owner : null
          if (id && !seen.has(String(id))) {
            seen.add(String(id))
            items.push({
              id,
              name: item.owner_name || 'Rental owner',
              detail: item.listing_title || 'Rental request',
            })
          }
        })
        setCandidates(items)
      }
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Unable to load possible contacts.'))
    } finally {
      setLoadingCandidates(false)
    }
  }

  const startConversation = async () => {
    if (!candidateId) return
    setBusy(true)
    setError('')
    try {
      const conversation = await messagingService.startConversation(candidateId)
      setConversations((current) =>
        current.some((item) => item.id === conversation.id)
          ? current
          : [conversation, ...current],
      )
      setSelectedId(conversation.id)
      setShowStart(false)
      loadUnread()
    } catch (requestError) {
      setError(
        getApiErrorMessage(
          requestError,
          'You can only message someone after a real job, booking or rental interaction.',
        ),
      )
    } finally {
      setBusy(false)
    }
  }

  const sendMessage = async (event) => {
    event.preventDefault()
    const text = body.trim()
    if (!text || !selectedId) return
    setBusy(true)
    setError('')
    try {
      const message = await messagingService.send(selectedId, text)
      setMessages((current) => [...current, message])
      setBody('')
      setConversations((current) =>
        current.map((item) =>
          item.id === selectedId ? { ...item, last_message: text, updated_at: message.created_at } : item,
        ),
      )
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Unable to send this message.'))
    } finally {
      setBusy(false)
    }
  }

  if (loading) return <LoadingState label="Loading your messages…" />

  return (
    <div className="space-y-5 animate-fade-up">
      {error && (
        <div className="flex items-center gap-3 rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <AlertCircle className="h-5 w-5 shrink-0" />
          {error}
        </div>
      )}

      <div className="card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="font-display text-base font-bold text-navy-900">
              Conversations
              {unreadCount > 0 && (
                <span className="ml-2 rounded-full bg-teal-600 px-2 py-0.5 text-[11px] font-bold text-white">
                  {unreadCount} unread
                </span>
              )}
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Private threads with people you have already worked with on Servana.
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={openStart}>
            <Plus className="h-3.5 w-3.5" />
            New message
          </Button>
        </div>

        {showStart && (
          <div className="border-b border-slate-100 bg-cloud/60 px-5 py-4">
            <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
              <SelectField
                label={isEmployer ? 'Choose a worker' : 'Choose an employer'}
                name="conversation-contact"
                options={candidates.map((item) => ({
                  value: item.id,
                  label: `${item.name} — ${item.detail}`,
                }))}
                placeholder={loadingCandidates ? 'Loading contacts…' : 'Select a contact'}
                value={candidateId}
                onChange={(event) => setCandidateId(event.target.value)}
                disabled={loadingCandidates || candidates.length === 0}
                hint="Only contacts from an application, hiring request, booking or rental can be messaged."
              />
              <div className="flex gap-2">
                <Button size="sm" onClick={startConversation} disabled={!candidateId || busy}>
                  {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <MessageSquare className="h-3.5 w-3.5" />}
                  Start
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setShowStart(false)}>
                  Cancel
                </Button>
              </div>
            </div>
          </div>
        )}

        <div className="grid min-h-[520px] md:grid-cols-[290px_1fr]">
          <aside className="border-b border-slate-100 md:border-b-0 md:border-r">
            {conversations.length === 0 ? (
              <p className="px-5 py-10 text-center text-xs text-slate-400">
                No conversations yet. Start one from an existing interaction.
              </p>
            ) : (
              <div className="max-h-[520px] overflow-y-auto p-2.5">
                {conversations.map((conversation) => (
                  <button
                    key={conversation.id}
                    type="button"
                    onClick={() => setSelectedId(conversation.id)}
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition ${
                      conversation.id === selectedId ? 'bg-teal-50' : 'hover:bg-cloud'
                    }`}
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-navy-900 text-sm font-bold text-white">
                      {(conversation.other_user?.full_name || '?').charAt(0)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-bold text-navy-900">
                        {conversation.other_user?.full_name || 'Conversation'}
                      </span>
                      <span className="block truncate text-[11px] text-slate-400">
                        {typeof conversation.last_message === 'string'
                          ? conversation.last_message
                          : conversation.last_message?.body || 'No messages yet'}
                      </span>
                    </span>
                    {conversation.unread_count > 0 && (
                      <span className="rounded-full bg-teal-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                        {conversation.unread_count}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </aside>

          <section className="flex min-h-[520px] flex-col">
            {!selected ? (
              <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
                <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-teal-700">
                  <MessageSquare className="h-6 w-6" />
                </span>
                <h3 className="mt-4 font-display text-base font-bold text-navy-900">
                  Select a conversation
                </h3>
                <p className="muted mt-1 text-xs">Your private messages will appear here.</p>
              </div>
            ) : (
              <>
                <header className="flex items-center gap-3 border-b border-slate-100 px-5 py-4">
                  <button
                    type="button"
                    onClick={() => setSelectedId(null)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 md:hidden"
                    aria-label="Back to conversations"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                    <UserRound className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-navy-900">
                      {selected.other_user?.full_name || 'Conversation'}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {selected.other_user?.role === 'EMPLOYER' ? 'Employer' : 'Worker'}
                      {selected.other_user?.is_verified ? ' · Verified' : ''}
                    </p>
                  </div>
                </header>

                <div className="flex-1 space-y-3 overflow-y-auto bg-cloud/30 px-5 py-5">
                  {threadLoading ? (
                    <div className="flex items-center gap-2 text-xs font-semibold text-slate-400">
                      <Loader2 className="h-4 w-4 animate-spin text-teal-600" />
                      Loading messages…
                    </div>
                  ) : messages.length === 0 ? (
                    <p className="py-12 text-center text-xs text-slate-400">
                      No messages yet. Say hello to start the conversation.
                    </p>
                  ) : (
                    messages.map((message) => {
                      const mine = message.sender === user?.id
                      return (
                        <div
                          key={message.id}
                          className={`flex ${mine ? 'justify-end' : 'justify-start'}`}
                        >
                          <div
                            className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-[13px] leading-5 shadow-soft ${
                              mine
                                ? 'rounded-br-sm bg-teal-600 text-white'
                                : 'rounded-bl-sm border border-slate-100 bg-white text-navy-800'
                            }`}
                          >
                            <p className="whitespace-pre-wrap break-words">{message.body}</p>
                            <p className={`mt-1 text-[10px] ${mine ? 'text-teal-100' : 'text-slate-400'}`}>
                              {formatRelative(message.created_at)}
                              {mine && message.is_read ? ' · Read' : ''}
                            </p>
                          </div>
                        </div>
                      )
                    })
                  )}
                </div>

                <form onSubmit={sendMessage} className="flex items-end gap-3 border-t border-slate-100 px-5 py-4">
                  <InputField
                    name="message-body"
                    placeholder="Write a message…"
                    value={body}
                    onChange={(event) => setBody(event.target.value)}
                    className="flex-1"
                    multiline
                    rows={2}
                  />
                  <Button type="submit" disabled={!body.trim() || busy}>
                    {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                    Send
                  </Button>
                </form>
              </>
            )}
          </section>
        </div>
      </div>
    </div>
  )
}
