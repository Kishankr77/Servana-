import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ArrowRight, CircleHelp, Mail, Menu, Phone, X } from 'lucide-react'
import Logo from './Logo'
import Button from './Button'

const navLinks = [
  { label: 'Home', to: '/' },
  { label: 'Find Workers', to: '/employer/find-workers' },
  { label: 'Find Jobs', to: '/worker/find-work' },
  { label: 'Services', to: '/#services' },
  { label: 'How It Works', to: '/#how-it-works' },
  { label: 'About Us', to: '/#about' },
]

const landingNavLinks = [
  { label: 'Home', to: '/' },
  { label: 'How It Works', to: '/#how-it-works' },
  { label: 'About Us', to: '/#about' },
]

// These match the public contact details already shown in Footer.jsx.
const CONTACT_PHONE_HREF = 'tel:+918045678900'
const CONTACT_EMAIL_HREF = 'mailto:hello@servana.in'

export default function Navbar({ compact = false, variant = 'default' }) {
  const [open, setOpen] = useState(false)
  const [notice, setNotice] = useState('')
  const location = useLocation()
  const menuRef = useRef(null)
  const isLanding = variant === 'landing'

  useEffect(() => {
    setOpen(false)
  }, [location.pathname, location.hash])

  useEffect(() => {
    if (!open) return undefined

    const handlePointerDown = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setOpen(false)
      }
    }

    const handleKeyDown = (event) => {
      if (event.key !== 'Escape') return
      if (menuRef.current?.contains(document.activeElement)) {
        menuRef.current.querySelector('[aria-controls="landing-menu"]')?.focus()
      }
      setOpen(false)
    }

    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('touchstart', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('touchstart', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  useEffect(() => {
    if (!open) setNotice('')
  }, [open])

  // Temporary handler until a dedicated help centre route exists.
  const handleHelp = () => {
    setNotice('Help centre is coming soon.')
  }

  const isActive = (to) => {
    if (isLanding && to === '/') {
      return location.pathname === '/' && !location.hash
    }

    return to.includes('#')
      ? location.hash === `#${to.split('#')[1]}`
      : location.pathname === to
  }

  if (isLanding) {
    return (
      <header className="fixed left-1/2 top-5 z-50 w-[90%] max-w-7xl -translate-x-1/2">
        <div className="nav-shell relative flex h-16 items-center justify-between gap-4 rounded-[22px] px-4 sm:px-6">
          <div
            className="pointer-events-none absolute inset-x-10 -top-px h-px bg-gradient-to-r from-transparent via-teal-300/70 to-transparent"
            aria-hidden="true"
          />
          <Logo compact={compact} landing light />

          <nav
            className="absolute left-1/2 top-1/2 hidden -translate-x-1/2 -translate-y-1/2 items-center gap-1 lg:flex"
            aria-label="Primary navigation"
          >
            {landingNavLinks.map((link) => {
              const active = isActive(link.to)
              return (
                <Link
                  key={link.label}
                  to={link.to}
                  aria-current={active ? (link.to === '/' ? 'page' : 'location') : undefined}
                  className={`group relative isolate rounded-full px-4 py-2 text-[13px] font-semibold transition-colors duration-300 ${
                    active ? 'text-white' : 'text-white/60 hover:text-white'
                  }`}
                >
                  {active && (
                    <span
                      className="absolute inset-0 -z-10 rounded-full border border-teal-300/20 bg-white/[0.07] shadow-[0_0_28px_-8px_rgba(45,212,191,0.55)]"
                      aria-hidden="true"
                    />
                  )}
                  <span className="relative">{link.label}</span>
                  <span
                    className={`absolute -bottom-0.5 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-teal-300 transition-all duration-300 ${
                      active ? 'scale-100 opacity-100' : 'scale-0 opacity-0'
                    }`}
                    aria-hidden="true"
                  />
                </Link>
              )
            })}
          </nav>

          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setOpen((value) => !value)}
              aria-label={open ? 'Close menu' : 'Open menu'}
              aria-expanded={open}
              aria-controls="landing-menu"
              className={`group flex h-10 w-10 items-center justify-center rounded-xl border text-white/80 transition duration-300 hover:border-teal-300/30 hover:bg-white/[0.08] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-300 ${
                open ? 'border-teal-300/30 bg-white/[0.08]' : 'border-white/10 bg-white/[0.04]'
              }`}
            >
              <span className="relative flex h-4 w-5 flex-col justify-between" aria-hidden="true">
                <span
                  className={`hamburger-line ${open ? 'translate-y-[7px] rotate-45' : ''}`}
                />
                <span className={`hamburger-line ${open ? 'scale-x-50 opacity-0' : ''}`} />
                <span
                  className={`hamburger-line ${open ? '-translate-y-[7px] -rotate-45' : ''}`}
                />
              </span>
            </button>

            <div
              id="landing-menu"
              aria-hidden={!open}
              className={`nav-dropdown absolute right-0 top-[calc(100%+14px)] max-h-[calc(100dvh-6rem)] w-64 max-w-[calc(100vw-4rem)] origin-top-right overflow-x-hidden overflow-y-auto overscroll-contain rounded-2xl p-2 transition-all duration-300 ease-out ${
                open
                  ? 'pointer-events-auto visible translate-y-0 scale-100 opacity-100'
                  : 'pointer-events-none invisible -translate-y-1 scale-95 opacity-0'
              }`}
            >
              <div
                className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-teal-300/60 to-transparent"
                aria-hidden="true"
              />

              <div className="lg:hidden">
                <nav className="flex flex-col gap-0.5" aria-label="Mobile navigation">
                  {landingNavLinks.map((link) => (
                    <Link
                      key={link.label}
                      to={link.to}
                      onClick={() => setOpen(false)}
                      aria-current={isActive(link.to) ? (link.to === '/' ? 'page' : 'location') : undefined}
                      className={`rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                        isActive(link.to)
                          ? 'border border-teal-300/20 bg-white/[0.07] text-teal-200'
                          : 'border border-transparent text-white/75 hover:bg-white/[0.06] hover:text-white'
                      }`}
                    >
                      {link.label}
                    </Link>
                  ))}
                </nav>
              </div>

              <div className="my-2 h-px bg-white/[0.07] lg:hidden" />

              <div role="group" aria-labelledby="landing-services-label">
                <p
                  id="landing-services-label"
                  className="px-3 pb-1.5 pt-2 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500"
                >
                  Services
                </p>

                <a
                  href={CONTACT_PHONE_HREF}
                  onClick={() => setOpen(false)}
                  className="group flex items-center gap-3 rounded-xl px-2.5 py-2.5 text-sm font-medium text-white/75 transition hover:bg-white/[0.06] hover:text-white"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-teal-300 transition group-hover:border-teal-300/30 group-hover:bg-teal-400/10 group-hover:text-teal-200">
                    <Phone className="h-4 w-4" />
                  </span>
                  Contact Us
                </a>

                <button
                  type="button"
                  onClick={handleHelp}
                  className="group flex w-full items-center gap-3 rounded-xl px-2.5 py-2.5 text-left text-sm font-medium text-white/75 transition hover:bg-white/[0.06] hover:text-white"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-teal-300 transition group-hover:border-teal-300/30 group-hover:bg-teal-400/10 group-hover:text-teal-200">
                    <CircleHelp className="h-4 w-4" />
                  </span>
                  Help
                </button>

                <a
                  href={CONTACT_EMAIL_HREF}
                  onClick={() => setOpen(false)}
                  className="group flex items-center gap-3 rounded-xl px-2.5 py-2.5 text-sm font-medium text-white/75 transition hover:bg-white/[0.06] hover:text-white"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-teal-300 transition group-hover:border-teal-300/30 group-hover:bg-teal-400/10 group-hover:text-teal-200">
                    <Mail className="h-4 w-4" />
                  </span>
                  Mail Us
                </a>

                {notice && (
                  <p
                    role="status"
                    className="px-3 pb-1 pt-1 text-[11px] leading-5 text-slate-400"
                  >
                    {notice}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>
    )
  }

  return (
    <header className="sticky top-0 z-50 border-b border-slate-100 bg-white/85 backdrop-blur-xl">
      <div className="container-x flex h-[74px] items-center justify-between gap-6">
        <Logo compact={compact} />

        {!compact && (
          <nav className="hidden items-center gap-6 lg:flex" aria-label="Primary navigation">
            {navLinks.map((link) => (
              <Link
                key={link.label}
                to={link.to}
                className={`relative text-[13px] font-semibold transition-colors ${
                  isActive(link.to)
                    ? 'text-teal-700'
                    : 'text-navy-800/70 hover:text-navy-900'
                }`}
              >
                {link.label}
                {isActive(link.to) && (
                  <span className="absolute -bottom-2 left-0 h-0.5 w-full rounded-full bg-teal-500" />
                )}
              </Link>
            ))}
          </nav>
        )}

        <div className="hidden items-center gap-3 sm:flex">
          <Link
            to="/login"
            className="text-[13px] font-semibold text-navy-800 transition hover:text-teal-700"
          >
            Login
          </Link>
          <Button to="/register" size="sm" variant="secondary">
            Get Started <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </div>

        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-navy-800 transition hover:bg-slate-50 lg:hidden"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-slate-100 bg-white lg:hidden">
          <nav className="container-x flex flex-col py-4" aria-label="Mobile navigation">
            {!compact &&
              navLinks.map((link) => (
                <Link
                  key={link.label}
                  to={link.to}
                  className={`rounded-lg px-3 py-2.5 text-sm font-semibold transition ${
                    isActive(link.to)
                      ? 'bg-teal-50 text-teal-700'
                      : 'text-navy-800 hover:bg-slate-50'
                  }`}
                >
                  {link.label}
                </Link>
              ))}
            <Link
              to="/"
              className="rounded-lg px-3 py-2.5 text-sm font-semibold text-navy-800 hover:bg-slate-50 lg:hidden"
            >
              Home
            </Link>
            <div className="mt-3 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4">
              <Button to="/login" variant="outline" size="sm">
                Login
              </Button>
              <Button to="/register" size="sm">
                Get Started
              </Button>
            </div>
          </nav>
        </div>
      )}
    </header>
  )
}
