import { BadgeCheck, CheckCircle2, MapPin, Sparkles } from 'lucide-react'
import Navbar from './Navbar'

export default function AuthLayout({
  eyebrow,
  title,
  description,
  children,
  sideTitle = 'Built for local work',
  sideDescription = 'A cleaner way to connect nearby talent with real opportunities.',
  sideItems = [],
  footer,
}) {
  return (
    <div className="min-h-screen bg-cloud">
      <Navbar compact />

      <main className="container-x grid items-start gap-10 py-10 lg:grid-cols-[0.95fr_1.05fr] lg:gap-16 lg:py-14">
        <aside className="relative hidden overflow-hidden rounded-4xl bg-navy-900 p-10 text-white shadow-lift lg:sticky lg:top-28 lg:block">
          <div className="bg-grid absolute inset-0 opacity-70" aria-hidden="true" />
          <div className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-teal-500/20 blur-3xl" />
          <div className="absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-teal-400/10 blur-3xl" />

          <div className="relative">
            <span className="pill bg-white/10 text-teal-200 ring-1 ring-inset ring-white/10">
              <Sparkles className="h-3.5 w-3.5" /> The Servana way
            </span>
            <h2 className="mt-8 font-display text-3xl font-bold leading-tight">
              {sideTitle}
            </h2>
            <p className="mt-4 max-w-md text-sm leading-6 text-white/60">{sideDescription}</p>

            <div className="mt-10 space-y-4">
              {sideItems.map((item) => (
                <div key={item} className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-teal-500/20 text-teal-300">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  </span>
                  <p className="text-sm text-white/75">{item}</p>
                </div>
              ))}
            </div>

            <div className="mt-12 rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-500/20 text-teal-300">
                  <MapPin className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-sm font-semibold">Hyperlocal by default</p>
                  <p className="text-xs text-white/50">Find help within your neighbourhood</p>
                </div>
              </div>
            </div>

            <div className="mt-8 flex items-center gap-2 text-xs text-white/40">
              <BadgeCheck className="h-4 w-4 text-teal-400" />
              Preview environment · no data is sent to a server
            </div>
          </div>
        </aside>

        <section className="card p-6 sm:p-9 lg:p-10">
          <span className="eyebrow">{eyebrow}</span>
          <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-navy-900 sm:text-[34px]">
            {title}
          </h1>
          <p className="muted mt-3 max-w-xl">{description}</p>
          <div className="mt-8">{children}</div>
          {footer && <div className="mt-8 border-t border-slate-100 pt-6">{footer}</div>}
        </section>
      </main>
    </div>
  )
}
