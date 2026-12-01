import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ArrowRight, Menu, X } from 'lucide-react'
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

export default function Navbar({ compact = false }) {
  const [open, setOpen] = useState(false)
  const location = useLocation()

  useEffect(() => {
    setOpen(false)
  }, [location.pathname, location.hash])

  const isActive = (to) =>
    to.includes('#')
      ? location.hash === `#${to.split('#')[1]}`
      : location.pathname === to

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
