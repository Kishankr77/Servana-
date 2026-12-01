import { useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  BadgeCheck,
  BriefcaseBusiness,
  CheckCircle2,
  Globe2,
  Handshake,
  MapPin,
  MapPinned,
  MessageCircle,
  Quote,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  UserRoundPlus,
  Users,
  Zap,
} from 'lucide-react'

import Navbar from '../../components/Navbar'
import Footer from '../../components/Footer'
import Button from '../../components/Button'
import SearchBar from '../../components/SearchBar'
import CategoryCard from '../../components/CategoryCard'
import WorkerCard from '../../components/WorkerCard'
import JobCard from '../../components/JobCard'
import ProfileAvatar from '../../components/ProfileAvatar'
import { categories, jobs, testimonials, workers } from '../../data/demoData'

function SectionHeading({ eyebrow, title, description, action }) {
  return (
    <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
      <div className="max-w-2xl">
        <span className="eyebrow">{eyebrow}</span>
        <h2 className="heading-lg mt-3 text-balance">{title}</h2>
        {description && <p className="muted mt-3 max-w-xl">{description}</p>}
      </div>
      {action}
    </div>
  )
}

const steps = [
  {
    icon: UserRoundPlus,
    title: 'Create your profile',
    text: 'Employers or workers set up a profile in a few focused steps.',
  },
  {
    icon: Search,
    title: 'Search nearby',
    text: 'Filter by skill, neighbourhood, PIN code, availability and pay.',
  },
  {
    icon: MessageCircle,
    title: 'Connect directly',
    text: 'Review profiles, send invites and agree on the details upfront.',
  },
  {
    icon: CheckCircle2,
    title: 'Get work done',
    text: 'Build a trusted local network one completed job at a time.',
  },
]

const whyItems = [
  {
    icon: ShieldCheck,
    title: 'Verified local profiles',
    text: 'Badges and clear profile details help you hire with more confidence.',
  },
  {
    icon: MapPinned,
    title: 'Truly hyperlocal',
    text: 'Search by area and PIN code to find people who are actually nearby.',
  },
  {
    icon: Zap,
    title: 'Fast, simple matching',
    text: 'A focused search experience that removes the noise from hiring.',
  },
  {
    icon: Handshake,
    title: 'Opportunity for everyone',
    text: 'From skilled trades to community volunteering, every contribution counts.',
  },
]

const trustStats = [
  { value: '2,600+', label: 'Local profiles' },
  { value: '180+', label: 'Neighbourhoods' },
  { value: '4.9 / 5', label: 'Average rating' },
  { value: '92%', label: 'Repeat requests' },
]

const professions = [
  'Electricians',
  'Cleaners',
  'Tutors',
  'Delivery partners',
  'Designers',
  'Painters',
  'Event staff',
  'Volunteers',
]

export default function Landing() {
  const navigate = useNavigate()

  const handleSearch = ({ skill, location, pincode }) => {
    const params = new URLSearchParams()
    if (skill.trim()) params.set('skill', skill.trim())
    if (location.trim()) params.set('location', location.trim())
    if (pincode.trim()) params.set('pin', pincode.trim())
    navigate(`/employer/find-workers${params.toString() ? `?${params}` : ''}`)
  }

  return (
    <div className="min-h-screen bg-white">
      <Navbar />

      <main>
        {/* Hero */}
        <section className="relative overflow-hidden bg-navy-950 pb-32 pt-14 text-white sm:pt-20">
          <div className="bg-grid absolute inset-0 opacity-60" aria-hidden="true" />
          <div
            className="absolute -left-40 top-10 h-[420px] w-[420px] rounded-full bg-teal-500/20 blur-[120px]"
            aria-hidden="true"
          />
          <div
            className="absolute -right-24 top-1/3 h-[360px] w-[360px] rounded-full bg-teal-400/10 blur-[110px]"
            aria-hidden="true"
          />

          <div className="container-x relative grid items-center gap-16 lg:grid-cols-[1.05fr_0.95fr]">
            <div className="animate-fade-up">
              <span className="pill bg-white/10 text-teal-200 ring-1 ring-inset ring-white/15">
                <Sparkles className="h-3.5 w-3.5" />
                Hyperlocal workforce marketplace
              </span>

              <h1 className="mt-7 font-display text-[2.6rem] font-extrabold leading-[1.08] tracking-tight text-balance sm:text-6xl lg:text-[4rem]">
                Find the Right People.
                <br />
                <span className="bg-gradient-to-r from-teal-300 via-teal-400 to-emerald-300 bg-clip-text text-transparent">
                  Get Your Work Done.
                </span>
              </h1>

              <p className="mt-6 max-w-2xl text-base leading-7 text-white/65 sm:text-lg">
                Connect with trusted local workers, skilled professionals, and volunteers in your
                neighbourhood. Hire talent or discover opportunities with Servana.
              </p>

              <div className="mt-9 max-w-3xl">
                <SearchBar onSearch={handleSearch} />
                <p className="mt-3 flex items-center gap-2 text-[11px] text-white/40">
                  <BadgeCheck className="h-3.5 w-3.5 text-teal-400" />
                  Preview mode · the sample search uses demo listings only
                </p>
              </div>

              <div className="mt-8 flex flex-wrap gap-3">
                <Button to="/employer/find-workers" size="lg">
                  Hire a Worker <ArrowRight className="h-4 w-4" />
                </Button>
                <Button to="/worker/find-work" size="lg" variant="light">
                  Find Work <ArrowRight className="h-4 w-4" />
                </Button>
              </div>

              <div className="mt-10 flex flex-wrap items-center gap-x-7 gap-y-3 text-xs text-white/50">
                <span className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-teal-400" /> No registration to browse
                </span>
                <span className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-teal-400" /> Local by design
                </span>
                <span className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-teal-400" /> Built for India
                </span>
              </div>
            </div>

            {/* Hero preview panel */}
            <div className="relative mx-auto w-full max-w-lg">
              <div
                className="absolute -inset-8 rounded-[3rem] bg-teal-500/10 blur-3xl"
                aria-hidden="true"
              />
              <div className="relative rounded-4xl border border-white/15 bg-white/10 p-5 shadow-lift backdrop-blur-xl sm:p-6">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-500/20 text-teal-300">
                      <Users className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-sm font-bold">Live local matches</p>
                      <p className="text-[11px] text-white/45">Indiranagar, Bengaluru</p>
                    </div>
                  </div>
                  <span className="pill bg-teal-500/15 text-teal-200">Demo preview</span>
                </div>

                <div className="mt-5 space-y-3">
                  {workers.slice(0, 3).map((worker) => (
                    <div
                      key={worker.id}
                      className="flex items-center gap-3 rounded-2xl border border-white/10 bg-navy-900/60 p-3.5"
                    >
                      <ProfileAvatar
                        name={worker.name}
                        tone={worker.tone}
                        size="md"
                        online
                        ring
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <p className="truncate text-sm font-bold">{worker.name}</p>
                          {worker.verified && (
                            <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-teal-400" />
                          )}
                        </div>
                        <p className="truncate text-[11px] text-white/50">{worker.profession}</p>
                      </div>
                      <span className="flex shrink-0 items-center gap-1 rounded-lg bg-white/10 px-2 py-1 text-[11px] font-bold text-amber-300">
                        <Star className="h-3 w-3 fill-current" /> {worker.rating}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="mt-4 rounded-2xl bg-white p-4 text-navy-900">
                  <div className="flex items-center gap-2 text-sm font-bold">
                    <MapPin className="h-4 w-4 text-teal-600" />
                    12 workers within 3 km
                  </div>
                  <div className="mt-3 flex gap-1.5">
                    {[65, 90, 45, 78, 55, 72, 38].map((height, index) => (
                      <span
                        key={index}
                        className="flex-1 rounded-full bg-teal-500/25"
                        style={{ height: `${height / 12}px` }}
                      />
                    ))}
                  </div>
                  <p className="mt-3 text-[11px] text-slate-400">
                    Sample visualisation · no live location data
                  </p>
                </div>
              </div>

              <div className="absolute -bottom-20 -left-5 z-10 hidden animate-float items-center gap-3 rounded-2xl border border-white/10 bg-white p-4 text-navy-900 shadow-lift sm:flex">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                  <BriefcaseBusiness className="h-5 w-5" />
                </span>
                <div>
                  <p className="font-display text-lg font-bold leading-none">4.9/5</p>
                  <p className="mt-1 text-[11px] text-slate-400">Average local rating</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Popular Categories */}
        <section id="services" className="container-x py-20 sm:py-24">
          <SectionHeading
            eyebrow="Popular categories"
            title="Every kind of local help, in one place"
            description="Browse the services neighbours use most — from everyday home support to specialist skills."
            action={
              <Button to="/employer/find-workers" variant="outline" size="sm">
                Explore all workers <ArrowRight className="h-4 w-4" />
              </Button>
            }
          />
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((category) => (
              <CategoryCard key={category.id} category={category} />
            ))}
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="border-y border-slate-100 bg-cloud py-20 sm:py-24">
          <div className="container-x">
            <SectionHeading
              eyebrow="How Servana works"
              title="From search to done, in four simple steps"
              description="A straightforward flow designed for real neighbourhood work."
            />
            <div className="relative mt-12 grid gap-8 md:grid-cols-4">
              <div className="absolute left-0 right-0 top-7 hidden h-px bg-gradient-to-r from-teal-200 via-teal-400 to-teal-200 md:block" />
              {steps.map((step, index) => {
                const Icon = step.icon
                return (
                  <div key={step.title} className="relative">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-teal-100 bg-white text-teal-700 shadow-soft">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-navy-900 text-[10px] font-bold text-white">
                      0{index + 1}
                    </span>
                    <h3 className="mt-5 font-display text-base font-bold text-navy-900">
                      {step.title}
                    </h3>
                    <p className="muted mt-2">{step.text}</p>
                  </div>
                )
              })}
            </div>
          </div>
        </section>

        {/* Featured workers */}
        <section className="container-x py-20 sm:py-24">
          <SectionHeading
            eyebrow="Featured local workers"
            title="Meet people making work happen nearby"
            description="Sample profiles shown for the frontend preview."
            action={
              <Button to="/employer/find-workers" variant="outline" size="sm">
                View all workers <ArrowRight className="h-4 w-4" />
              </Button>
            }
          />
          <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {workers.slice(0, 3).map((worker) => (
              <WorkerCard key={worker.id} worker={worker} showActions={false} />
            ))}
          </div>
        </section>

        {/* Latest jobs */}
        <section className="bg-cloud py-20 sm:py-24">
          <div className="container-x">
            <SectionHeading
              eyebrow="Latest job opportunities"
              title="Fresh local work, posted recently"
              description="Live opportunities from employers across nearby neighbourhoods."
              action={
                <Button to="/worker/find-work" variant="outline" size="sm">
                  Browse all jobs <ArrowRight className="h-4 w-4" />
                </Button>
              }
            />
            <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {jobs.slice(0, 3).map((job) => (
                <JobCard key={job.id} job={job} showActions={false} />
              ))}
            </div>
          </div>
        </section>

        {/* Why choose */}
        <section className="container-x py-20 sm:py-24">
          <div className="mx-auto max-w-2xl text-center">
            <span className="eyebrow justify-center">Why choose Servana</span>
            <h2 className="heading-lg mt-3">Local connections, better outcomes</h2>
            <p className="muted mx-auto mt-4 max-w-xl">
              We focus on the details that matter when work happens close to home.
            </p>
          </div>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {whyItems.map((item) => {
              const Icon = item.icon
              return (
                <div key={item.title} className="card p-6">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                    <Icon className="h-5 w-5" />
                  </span>
                  <h3 className="mt-5 font-display text-[15px] font-bold text-navy-900">
                    {item.title}
                  </h3>
                  <p className="muted mt-2">{item.text}</p>
                </div>
              )
            })}
          </div>
        </section>

        {/* Trusted professionals / About */}
        <section id="about" className="relative overflow-hidden bg-navy-900 py-20 text-white sm:py-24">
          <div className="bg-grid absolute inset-0 opacity-60" aria-hidden="true" />
          <div className="container-x relative grid gap-14 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
            <div>
              <span className="eyebrow text-teal-300">Trusted professionals</span>
              <h2 className="mt-4 font-display text-3xl font-bold leading-tight sm:text-4xl">
                A neighbourhood network you can actually rely on
              </h2>
              <p className="mt-5 max-w-xl text-sm leading-7 text-white/60">
                Servana is being built to make local work visible, fair and straightforward. We bring
                employers and workers together around clear profiles, real skills and shared trust —
                so opportunities stay close to where people live.
              </p>
              <div className="mt-8 flex flex-wrap gap-2">
                {professions.map((profession) => (
                  <span
                    key={profession}
                    className="rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-white/70"
                  >
                    {profession}
                  </span>
                ))}
              </div>
              <Button to="/register" variant="light" className="mt-9">
                Join the network <ArrowRight className="h-4 w-4" />
              </Button>
            </div>

            <div className="grid grid-cols-2 gap-4">
              {trustStats.map((stat, index) => {
                const Icon = [Users, MapPin, Star, Globe2][index]
                return (
                  <div
                    key={stat.label}
                    className="rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur"
                  >
                    <Icon className="h-5 w-5 text-teal-300" />
                    <p className="mt-6 font-display text-3xl font-bold">{stat.value}</p>
                    <p className="mt-1 text-xs text-white/50">{stat.label}</p>
                  </div>
                )
              })}
              <p className="col-span-2 text-[11px] text-white/30">
                Numbers are illustrative sample data for frontend development.
              </p>
            </div>
          </div>
        </section>

        {/* Testimonials */}
        <section id="testimonials" className="container-x py-20 sm:py-24">
          <SectionHeading
            eyebrow="Testimonials"
            title="What local users are saying"
            description="Example quotes created for interface preview only."
          />
          <div className="mt-10 grid gap-5 lg:grid-cols-3">
            {testimonials.map((item) => (
              <figure key={item.name} className="card flex flex-col p-6">
                <Quote className="h-7 w-7 text-teal-200" />
                <div className="mt-4 flex gap-0.5 text-amber-400">
                  {[0, 1, 2, 3, 4].map((star) => (
                    <Star key={star} className="h-3.5 w-3.5 fill-current" />
                  ))}
                </div>
                <blockquote className="mt-4 flex-1 text-sm leading-6 text-navy-800">
                  “{item.quote}”
                </blockquote>
                <figcaption className="mt-6 flex items-center gap-3 border-t border-slate-100 pt-5">
                  <ProfileAvatar name={item.name} tone={item.tone} size="sm" />
                  <div>
                    <p className="text-[13px] font-bold text-navy-900">{item.name}</p>
                    <p className="text-[11px] text-slate-400">{item.role}</p>
                  </div>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>

        {/* CTA */}
        <section className="container-x pb-20 sm:pb-24">
          <div className="relative overflow-hidden rounded-4xl bg-gradient-to-br from-navy-900 via-navy-800 to-teal-800 px-6 py-14 text-center text-white sm:px-12 sm:py-16">
            <div className="bg-grid absolute inset-0 opacity-50" aria-hidden="true" />
            <div className="absolute -right-16 -top-24 h-64 w-64 rounded-full bg-teal-400/20 blur-3xl" />
            <div className="relative mx-auto max-w-2xl">
              <span className="pill bg-white/10 text-teal-200 ring-1 ring-inset ring-white/15">
                Get started today
              </span>
              <h2 className="mt-5 font-display text-3xl font-bold tracking-tight sm:text-4xl">
                Your next opportunity is closer than you think
              </h2>
              <p className="mt-4 text-sm leading-7 text-white/60">
                Join Servana as an employer looking for trusted help, or as a worker ready to find
                better local opportunities.
              </p>
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <Button to="/register" size="lg">
                  Create your account <ArrowRight className="h-4 w-4" />
                </Button>
                <Button to="/login" size="lg" variant="light">
                  Already registered? Login
                </Button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  )
}
