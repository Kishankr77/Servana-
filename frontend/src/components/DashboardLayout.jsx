import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Bell, ChevronDown, Loader2, Menu, Search } from 'lucide-react'
import Sidebar from './Sidebar'
import ProfileAvatar from './ProfileAvatar'
import { useAuth } from '../context/AuthContext'
import { notificationService } from '../services/api'

function formatNotificationTime(value) {
  if (!value) return ''
  const difference = Date.now() - new Date(value).getTime()
  const minutes = Math.floor(difference / 60000)
  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`
  const days = Math.floor(hours / 24)
  return `${days} day${days === 1 ? '' : 's'} ago`
}

export default function DashboardLayout({
  role = 'employer',
  title,
  subtitle,
  notifications,
  unreadNotifications,
  children,
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [signingOut, setSigningOut] = useState(false)
  const [fetchedNotifications, setFetchedNotifications] = useState([])
  const [fetchedUnread, setFetchedUnread] = useState(0)
  const navigate = useNavigate()
  const menuRef = useRef(null)
  const { user, signOut } = useAuth()

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setNotificationsOpen(false)
        setProfileOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  useEffect(() => {
    if (notifications !== undefined && unreadNotifications !== undefined) return undefined
    let active = true
    Promise.all([notificationService.list(), notificationService.unreadCount()])
      .then(([items, count]) => {
        if (!active) return
        setFetchedNotifications(items)
        setFetchedUnread(count)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [notifications, unreadNotifications])

  useEffect(() => {
    const refresh = () => {
      if (notifications !== undefined) return
      notificationService
        .unreadCount()
        .then((count) => setFetchedUnread(count))
        .catch(() => {})
    }
    window.addEventListener('servana:notifications-changed', refresh)
    return () => window.removeEventListener('servana:notifications-changed', refresh)
  }, [notifications])

  const visibleNotifications = notifications ?? fetchedNotifications
  const visibleUnread = unreadNotifications ?? fetchedUnread

  const isEmployer = role === 'employer'
  const dashboardPath = isEmployer ? '/employer/dashboard' : '/worker/dashboard'
  const searchPath = isEmployer ? '/employer/find-workers' : '/worker/find-work'
  const notificationPath = isEmployer ? '/employer/notifications' : '/worker/notifications'
  const profilePath = isEmployer ? '/employer/profile' : '/worker/profile'
  const profileName = user?.full_name || (isEmployer ? 'Employer account' : 'Worker account')
  const profileLabel = isEmployer ? 'Employer account' : 'Employee account'
  const picture = isEmployer ? null : user?.profile?.profile_picture

  const handleSearch = (event) => {
    event.preventDefault()
    const trimmed = query.trim()
    navigate(trimmed ? `${searchPath}?skill=${encodeURIComponent(trimmed)}` : searchPath)
  }

  const handleLogout = async () => {
    setSigningOut(true)
    try {
      await signOut()
      navigate('/login', { replace: true })
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <div className="min-h-screen bg-cloud">
      <Sidebar
        role={role}
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onLogout={handleLogout}
      />

      {sidebarOpen && (
        <button
          type="button"
          aria-label="Close sidebar"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-navy-950/50 backdrop-blur-sm lg:hidden"
        />
      )}

      <div className="lg:pl-[272px]">
        <header className="sticky top-0 z-30 flex h-[76px] items-center justify-between gap-4 border-b border-slate-200/80 bg-white/90 px-5 backdrop-blur-xl sm:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open sidebar"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-navy-800 transition hover:bg-slate-50 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate font-display text-lg font-bold text-navy-900">{title}</h1>
              <p className="hidden truncate text-xs text-slate-400 sm:block">{subtitle}</p>
            </div>
          </div>

          <div ref={menuRef} className="flex items-center gap-2 sm:gap-3">
            <form onSubmit={handleSearch} className="hidden md:block">
              <label className="relative block">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <span className="sr-only">Search</span>
                <input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder={isEmployer ? 'Search workers…' : 'Search opportunities…'}
                  className="h-10 w-52 rounded-xl border border-slate-200 bg-cloud pl-9 pr-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-teal-400 focus:bg-white focus:ring-4 focus:ring-teal-500/10 xl:w-64"
                />
              </label>
            </form>

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotificationsOpen((value) => !value)
                  setProfileOpen(false)
                }}
                aria-label="Notifications"
                aria-expanded={notificationsOpen}
                className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-navy-700 transition hover:bg-slate-50"
              >
                <Bell className="h-[18px] w-[18px]" />
                {visibleUnread > 0 && (
                  <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-teal-500 px-1 text-[9px] font-bold text-white ring-2 ring-white">
                    {visibleUnread > 9 ? '9+' : visibleUnread}
                  </span>
                )}
              </button>
              {notificationsOpen && (
                <div className="absolute right-0 top-12 z-40 w-[calc(100vw-2.5rem)] max-w-sm rounded-2xl border border-slate-200 bg-white p-3 shadow-lift">
                  <p className="px-2 pb-2 text-xs font-bold uppercase tracking-wider text-slate-400">
                    Notifications
                  </p>
                  {visibleNotifications.length === 0 ? (
                    <p className="px-3 py-4 text-sm text-slate-400">No notifications yet.</p>
                  ) : (
                    visibleNotifications.slice(0, 4).map((item) => (
                      <div
                        key={item.id}
                        className="rounded-xl px-3 py-2.5 transition hover:bg-cloud"
                      >
                        <p className="text-[13px] font-semibold text-navy-800">{item.title}</p>
                        <p className="mt-0.5 line-clamp-2 text-[11px] text-slate-500">
                          {item.message}
                        </p>
                        <p className="mt-0.5 text-[10px] text-slate-400">
                          {formatNotificationTime(item.created_at)}
                        </p>
                      </div>
                    ))
                  )}
                  <Link
                    to={notificationPath}
                    onClick={() => setNotificationsOpen(false)}
                    className="mt-1 block rounded-xl bg-teal-50 px-3 py-2.5 text-center text-xs font-bold text-teal-700 hover:bg-teal-100"
                  >
                    View all notifications
                  </Link>
                </div>
              )}
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((value) => !value)
                  setNotificationsOpen(false)
                }}
                aria-label="Account menu"
                aria-expanded={profileOpen}
                className="flex items-center gap-2 rounded-xl border border-slate-200 py-1.5 pl-1.5 pr-2.5 transition hover:bg-slate-50"
              >
                <ProfileAvatar
                  name={profileName}
                  src={picture}
                  tone={isEmployer ? 'navy' : 'teal'}
                  size="sm"
                />
                <span className="hidden text-left sm:block">
                  <span className="block max-w-32 truncate text-xs font-bold text-navy-900">
                    {profileName}
                  </span>
                  <span className="block text-[10px] text-slate-400">{profileLabel}</span>
                </span>
                <ChevronDown className="hidden h-3.5 w-3.5 text-slate-400 sm:block" />
              </button>
              {profileOpen && (
                <div className="absolute right-0 top-[58px] z-40 w-56 rounded-2xl border border-slate-200 bg-white p-2 shadow-lift">
                  <div className="border-b border-slate-100 px-3 py-2.5">
                    <p className="truncate text-sm font-bold text-navy-900">{profileName}</p>
                    <p className="text-[11px] text-slate-400">{profileLabel}</p>
                  </div>
                  <Link
                    to={dashboardPath}
                    onClick={() => setProfileOpen(false)}
                    className="block rounded-lg px-3 py-2 text-sm font-medium text-navy-800 hover:bg-cloud"
                  >
                    My dashboard
                  </Link>
                  <Link
                    to={profilePath}
                    onClick={() => setProfileOpen(false)}
                    className="block rounded-lg px-3 py-2 text-sm font-medium text-navy-800 hover:bg-cloud"
                  >
                    Profile settings
                  </Link>
                  <Link
                    to="/"
                    onClick={() => setProfileOpen(false)}
                    className="block rounded-lg px-3 py-2 text-sm font-medium text-navy-800 hover:bg-cloud"
                  >
                    Back to website
                  </Link>
                  <button
                    type="button"
                    disabled={signingOut}
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium text-rose-600 hover:bg-rose-50 disabled:opacity-60"
                  >
                    {signingOut ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                    Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="p-5 sm:p-8">
          <div className="mx-auto max-w-[1400px]">{children}</div>
        </main>
      </div>
    </div>
  )
}
