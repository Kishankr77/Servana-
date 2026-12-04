import { useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  BadgeCheck,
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
import ProfileAvatar from '../../components/ProfileAvatar'
import AnimatedBackground from '../../components/landing/AnimatedBackground'
import ScrollReveal from '../../components/landing/ScrollReveal'
import GlassCard from '../../components/landing/GlassCard'
import SectionHeading from '../../components/landing/SectionHeading'
import HeroPreview from '../../components/landing/HeroPreview'
import LandingCategoryCard from '../../components/landing/LandingCategoryCard'
import LandingWorkerCard from '../../components/landing/LandingWorkerCard'
import LandingJobCard from '../../components/landing/LandingJobCard'
import { categories, jobs, testimonials, workers } from '../../data/demoData'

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
    <div className="landing-shell relative min-h-screen overflow-x-clip">
      <AnimatedBackground />
      <Navbar variant="landing" />

      <main className="relative z-10">
        {/* Hero */}
        <section className="relative pb-28 pt-32 sm:pb-32 sm:pt-36 lg:pb-36 lg:pt-40">
          <div className="container-x grid grid-cols-1 items-center gap-16 lg:grid-cols-[1.02fr_0.98fr] lg:gap-12">
            <div>
              <ScrollReveal>
                <span className="pill border border-teal-300/20 bg-teal-400/10 text-teal-200 shadow-[0_0_35px_-12px_rgba(45,212,191,0.55)]">
                  <Sparkles className="h-3.5 w-3.5" />
                  Hyperlocal workforce marketplace
                </span>
              </ScrollReveal>

              <ScrollReveal delay={80}>
                <h1 className="mt-7 max-w-3xl font-display text-[2.65rem] font-extrabold leading-[1.04] tracking-[-0.03em] text-white text-balance sm:text-6xl lg:text-[4rem]">
                  Find the Right People.
                  <br className="hidden sm:block" />{' '}
                  <span className="text-gradient text-gradient--animated">Get Your Work Done.</span>
                </h1>
              </ScrollReveal>

              <ScrollReveal delay={160}>
                <p className="mt-6 max-w-xl text-base leading-7 text-slate-300/85 sm:text-lg">
                  Connect with trusted local workers, skilled professionals, and volunteers in your
                  neighbourhood. Hire talent or discover opportunities with Servana.
                </p>
              </ScrollReveal>

              <ScrollReveal delay={240}>
                <div className="mt-9 max-w-2xl">
                  <SearchBar onSearch={handleSearch} variant="landing" />
                  <p className="mt-3 flex items-center gap-2 text-[11px] text-slate-500">
                    <BadgeCheck className="h-3.5 w-3.5 text-teal-300" />
                    Sign in to search · the talent preview shows sample profiles
                  </p>
                </div>
              </ScrollReveal>

              <ScrollReveal delay={320}>
                <div className="mt-8 flex flex-wrap gap-3">
                  <Button to="/employer/find-workers" size="lg" variant="premium">
                    Hire a Worker <ArrowRight className="h-4 w-4" />
                  </Button>
                  <Button to="/worker/find-work" size="lg" variant="glass">
                    Find Work <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              </ScrollReveal>

              <ScrollReveal delay={400}>
                <div className="mt-10 flex flex-wrap items-center gap-x-7 gap-y-3 text-xs text-slate-400">
                  <span className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-teal-300" /> Preview without signing in
                  </span>
                  <span className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-teal-300" /> Local by design
                  </span>
                  <span className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-teal-300" /> Built for India
                  </span>
                </div>
              </ScrollReveal>
            </div>

            <ScrollReveal delay={240} className="relative">
              <HeroPreview workers={workers} />
            </ScrollReveal>
          </div>

          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-b from-transparent to-[#050a12]"
            aria-hidden="true"
          />
        </section>

        {/* Popular categories */}
        <section id="services" className="relative py-20 sm:py-24 lg:py-28">
          <div className="section-rule absolute inset-x-0 top-0" aria-hidden="true" />
          <div className="container-x">
            <ScrollReveal>
              <SectionHeading
                eyebrow="Popular categories"
                title="Every kind of local help, in one place"
                description="Browse the services neighbours use most — from everyday home support to specialist skills."
                action={
                  <Button to="/employer/find-workers" variant="glass" size="sm">
                    Explore all workers <ArrowRight className="h-4 w-4" />
                  </Button>
                }
              />
            </ScrollReveal>

            <div className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {categories.map((category, index) => (
                <ScrollReveal key={category.id} delay={index * 70} className="h-full">
                  <LandingCategoryCard category={category} index={index} />
                </ScrollReveal>
              ))}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section
          id="how-it-works"
          className="relative overflow-hidden py-20 sm:py-24 lg:py-28"
        >
          <div
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-transparent via-[#071321]/70 to-transparent"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -right-32 top-1/3 h-80 w-80 rounded-full bg-teal-400/[0.07] blur-[100px]"
            aria-hidden="true"
          />
          <div className="container-x relative">
            <ScrollReveal>
              <SectionHeading
                eyebrow="How Servana works"
                title="From search to done, in four simple steps"
                description="A straightforward flow designed for real neighbourhood work."
              />
            </ScrollReveal>

            <div className="relative mt-14">
              <div
                className="absolute left-7 top-4 h-[calc(100%-2rem)] w-px bg-gradient-to-b from-teal-300/40 via-white/10 to-transparent md:left-0 md:right-0 md:top-7 md:h-px md:w-auto md:bg-gradient-to-r"
                aria-hidden="true"
              />
              <div className="grid grid-cols-1 gap-8 md:grid-cols-4 md:gap-6">
                {steps.map((step, index) => {
                  const Icon = step.icon
                  return (
                    <ScrollReveal key={step.title} delay={index * 90} className="relative">
                      <div className="flex gap-4 md:block">
                        <div className="relative z-10 flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-teal-300/20 bg-[#071321] text-teal-300 shadow-[0_0_40px_-14px_rgba(45,212,191,0.7)]">
                          <Icon className="h-5 w-5" />
                          <span className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full border border-white/10 bg-[#050a12] text-[10px] font-bold text-teal-200">
                            0{index + 1}
                          </span>
                        </div>
                        <div className="md:mt-6">
                          <h3 className="font-display text-base font-bold text-white">
                            {step.title}
                          </h3>
                          <p className="mt-2 text-sm leading-6 text-slate-400">{step.text}</p>
                        </div>
                      </div>
                    </ScrollReveal>
                  )
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Featured workers */}
        <section className="relative py-20 sm:py-24 lg:py-28">
          <div className="container-x">
            <ScrollReveal>
              <SectionHeading
                eyebrow="Featured local workers"
                title="Meet people making work happen nearby"
                description="Sample profiles shown for the frontend preview."
                action={
                  <Button to="/employer/find-workers" variant="glass" size="sm">
                    View all workers <ArrowRight className="h-4 w-4" />
                  </Button>
                }
              />
            </ScrollReveal>

            <div className="mt-12 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {workers.slice(0, 3).map((worker, index) => (
                <ScrollReveal key={worker.id} delay={index * 80} className="h-full">
                  <LandingWorkerCard worker={worker} />
                </ScrollReveal>
              ))}
            </div>
          </div>
        </section>

        {/* Latest jobs */}
        <section className="relative overflow-hidden py-20 sm:py-24 lg:py-28">
          <div
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-transparent via-[#071321]/60 to-transparent"
            aria-hidden="true"
          />
          <div className="container-x relative">
            <ScrollReveal>
              <SectionHeading
                eyebrow="Latest job opportunities"
                title="Fresh local work, posted recently"
                description="Sample opportunities shown for the frontend preview."
                action={
                  <Button to="/worker/find-work" variant="glass" size="sm">
                    Browse all jobs <ArrowRight className="h-4 w-4" />
                  </Button>
                }
              />
            </ScrollReveal>

            <div className="mt-12 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {jobs.slice(0, 3).map((job, index) => (
                <ScrollReveal key={job.id} delay={index * 80} className="h-full">
                  <LandingJobCard job={job} />
                </ScrollReveal>
              ))}
            </div>
          </div>
        </section>

        {/* Why choose */}
        <section className="relative py-20 sm:py-24 lg:py-28">
          <div className="container-x">
            <ScrollReveal>
              <SectionHeading
                align="center"
                eyebrow="Why choose Servana"
                title="Local connections, better outcomes"
                description="We focus on the details that matter when work happens close to home."
              />
            </ScrollReveal>

            <div className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {whyItems.map((item, index) => {
                const Icon = item.icon
                return (
                  <ScrollReveal key={item.title} delay={index * 70} className="h-full">
                    <GlassCard className="group flex h-full flex-col rounded-3xl p-6 hover:-translate-y-1">
                      <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-teal-300/20 bg-teal-400/10 text-teal-300 shadow-[0_0_30px_-12px_rgba(45,212,191,0.7)]">
                        <Icon className="h-5 w-5" />
                      </span>
                      <h3 className="mt-5 font-display text-[15px] font-bold text-white">
                        {item.title}
                      </h3>
                      <p className="mt-2 text-sm leading-6 text-slate-400">{item.text}</p>
                      <div className="mt-auto pt-6">
                        <div className="h-px w-full bg-gradient-to-r from-teal-300/40 to-transparent opacity-0 transition duration-300 group-hover:opacity-100" />
                      </div>
                    </GlassCard>
                  </ScrollReveal>
                )
              })}
            </div>
          </div>
        </section>

        {/* About */}
        <section id="about" className="relative overflow-hidden py-20 sm:py-24 lg:py-28">
          <div
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-transparent via-[#0b1929]/70 to-transparent"
            aria-hidden="true"
          />
          <div className="bg-grid pointer-events-none absolute inset-0 opacity-20" aria-hidden="true" />
          <div
            className="pointer-events-none absolute -left-32 top-1/2 h-96 w-96 -translate-y-1/2 rounded-full bg-teal-400/10 blur-[120px]"
            aria-hidden="true"
          />
          <div className="container-x relative grid grid-cols-1 gap-14 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
            <ScrollReveal>
              <span className="eyebrow-dark">Trusted professionals</span>
              <h2 className="mt-4 max-w-xl font-display text-3xl font-bold leading-[1.15] tracking-[-0.02em] text-white sm:text-4xl lg:text-[2.75rem]">
                A neighbourhood network you can actually rely on
              </h2>
              <p className="mt-5 max-w-xl text-sm leading-7 text-slate-300/80 sm:text-base">
                Servana is being built to make local work visible, fair and straightforward. We bring
                employers and workers together around clear profiles, real skills and shared trust —
                so opportunities stay close to where people live.
              </p>
              <div className="mt-8 flex flex-wrap gap-2">
                {professions.map((profession) => (
                  <span
                    key={profession}
                    className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-slate-300 backdrop-blur-sm transition hover:border-teal-300/30 hover:text-teal-200"
                  >
                    {profession}
                  </span>
                ))}
              </div>
              <Button to="/register" variant="premium" className="mt-9">
                Join the network <ArrowRight className="h-4 w-4" />
              </Button>
            </ScrollReveal>

            <div className="grid grid-cols-2 gap-4">
              {trustStats.map((stat, index) => {
                const Icon = [Users, MapPin, Star, Globe2][index]
                return (
                  <ScrollReveal key={stat.label} delay={index * 80} className="h-full">
                    <GlassCard className="h-full rounded-3xl p-6">
                      <Icon className="h-5 w-5 text-teal-300" />
                      <p className="mt-6 font-display text-3xl font-bold text-white">{stat.value}</p>
                      <p className="mt-1 text-xs text-slate-400">{stat.label}</p>
                    </GlassCard>
                  </ScrollReveal>
                )
              })}
              <p className="col-span-2 text-[11px] text-slate-500">
                Numbers are illustrative sample data for frontend development.
              </p>
            </div>
          </div>
        </section>

        {/* Testimonials */}
        <section id="testimonials" className="relative py-20 sm:py-24 lg:py-28">
          <div className="container-x">
            <ScrollReveal>
              <SectionHeading
                eyebrow="Testimonials"
                title="What local users are saying"
                description="Example quotes created for interface preview only."
              />
            </ScrollReveal>

            <div className="mt-12 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {testimonials.map((item, index) => (
                <ScrollReveal key={item.name} delay={index * 80} className="h-full">
                  <GlassCard as="figure" className="flex h-full flex-col rounded-3xl p-6">
                    <Quote className="h-7 w-7 text-teal-300/70" />
                    <div className="mt-4 flex gap-0.5 text-amber-300">
                      {[0, 1, 2, 3, 4].map((star) => (
                        <Star key={star} className="h-3.5 w-3.5 fill-current" />
                      ))}
                    </div>
                    <blockquote className="mt-4 flex-1 text-sm leading-6 text-slate-300">
                      “{item.quote}”
                    </blockquote>
                    <figcaption className="mt-6 flex items-center gap-3 border-t border-white/[0.06] pt-5">
                      <ProfileAvatar name={item.name} tone={item.tone} size="sm" />
                      <div>
                        <p className="text-[13px] font-bold text-white">{item.name}</p>
                        <p className="text-[11px] text-slate-500">{item.role}</p>
                      </div>
                    </figcaption>
                  </GlassCard>
                </ScrollReveal>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="relative pb-24 pt-8 sm:pb-28">
          <div className="container-x">
            <ScrollReveal>
              <div className="gradient-border relative overflow-hidden rounded-[2.5rem] bg-[#06111f] px-6 py-14 text-center sm:px-12 sm:py-20">
                <div
                  className="pointer-events-none absolute inset-0 bg-[radial-gradient(700px_300px_at_50%_0%,rgba(45,212,191,0.16),transparent_70%)]"
                  aria-hidden="true"
                />
                <div
                  className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-teal-400/20 blur-3xl"
                  aria-hidden="true"
                />
                <div className="bg-grid pointer-events-none absolute inset-0 opacity-20" aria-hidden="true" />
                <div className="relative mx-auto max-w-2xl">
                  <span className="pill border border-white/10 bg-white/[0.06] text-teal-200">
                    Get started today
                  </span>
                  <h2 className="mt-5 font-display text-3xl font-bold tracking-[-0.02em] text-white text-balance sm:text-4xl">
                    Your next opportunity is closer than you think
                  </h2>
                  <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-slate-300/80">
                    Join Servana as an employer looking for trusted help, or as a worker ready to find
                    better local opportunities.
                  </p>
                  <div className="mt-8 flex flex-wrap justify-center gap-3">
                    <Button to="/register" size="lg" variant="premium">
                      Create your account <ArrowRight className="h-4 w-4" />
                    </Button>
                    <Button to="/login" size="lg" variant="glass">
                      Already registered? Login
                    </Button>
                  </div>
                </div>
              </div>
            </ScrollReveal>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  )
}
