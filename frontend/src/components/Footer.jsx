import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Check, Mail, MapPin, Phone } from 'lucide-react'
import Logo from './Logo'
import Button from './Button'

const columns = [
  {
    title: 'Platform',
    links: [
      { label: 'Home', to: '/' },
      { label: 'Find Workers', to: '/employer/find-workers' },
      { label: 'Find Jobs', to: '/worker/find-work' },
      { label: 'How It Works', to: '/#how-it-works' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'About Us', to: '/#about' },
      { label: 'Services', to: '/#services' },
      { label: 'Testimonials', to: '/#testimonials' },
      { label: 'Get Started', to: '/register' },
    ],
  },
  {
    title: 'Join Servana',
    links: [
      { label: 'Login', to: '/login' },
      { label: 'Employer Signup', to: '/register/employer' },
      { label: 'Worker Signup', to: '/register/employee' },
    ],
  },
]

export default function Footer() {
  const [subscribed, setSubscribed] = useState(false)

  return (
    <footer className="bg-navy-950 text-white">
      <div className="container-x py-16">
        <div className="grid gap-12 lg:grid-cols-[1.4fr_2fr]">
          <div>
            <Logo light />
            <p className="mt-5 max-w-sm text-sm leading-6 text-white/60">
              Local Talent. Trusted Connections. Better Opportunities. Servana makes it simple to
              hire nearby help or find work close to home.
            </p>
            <div className="mt-6 space-y-2.5 text-sm text-white/60">
              <p className="flex items-center gap-2.5">
                <MapPin className="h-4 w-4 text-teal-400" /> Bengaluru, India · Hyperlocal by design
              </p>
              <p className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 text-teal-400" /> hello@servana.in
              </p>
              <p className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 text-teal-400" /> +91 80 4567 8900
              </p>
            </div>
          </div>

          <div className="grid gap-10 sm:grid-cols-3">
            {columns.map((column) => (
              <div key={column.title}>
                <h4 className="text-[11px] font-bold uppercase tracking-[0.18em] text-white/40">
                  {column.title}
                </h4>
                <ul className="mt-5 space-y-3">
                  {column.links.map((link) => (
                    <li key={link.label}>
                      <Link
                        to={link.to}
                        className="text-sm text-white/70 transition hover:text-teal-300"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-14 flex flex-col gap-6 rounded-2xl border border-white/10 bg-white/5 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h4 className="font-display text-base font-bold">Get local updates from Servana</h4>
            <p className="mt-1 text-sm text-white/55">
              Preview signup — no email is sent in this phase.
            </p>
          </div>
          <form
            onSubmit={(event) => {
              event.preventDefault()
              setSubscribed(true)
            }}
            className="flex w-full max-w-md gap-2"
          >
            <input
              type="email"
              required
              placeholder="Your email address"
              aria-label="Email address for updates"
              className="h-11 min-w-0 flex-1 rounded-xl border border-white/15 bg-white/10 px-4 text-sm text-white outline-none placeholder:text-white/40 focus:border-teal-400 focus:ring-2 focus:ring-teal-400/30"
            />
            <Button type="submit" size="md" className="shrink-0">
              {subscribed ? <Check className="h-4 w-4" /> : <ArrowRight className="h-4 w-4" />}
              {subscribed ? 'Saved' : 'Join'}
            </Button>
          </form>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-white/10 pt-6 text-xs text-white/40 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Servana. All rights reserved.</p>
          <p>Live marketplace data powered by the Servana API · PostgreSQL-backed</p>
        </div>
      </div>
    </footer>
  )
}
