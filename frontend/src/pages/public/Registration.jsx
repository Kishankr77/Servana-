import { Link } from 'react-router-dom'
import { ArrowRight, BriefcaseBusiness, Check, ShieldCheck, Sparkles, UserRound } from 'lucide-react'
import Navbar from '../../components/Navbar'
import Footer from '../../components/Footer'
import Button from '../../components/Button'

const options = [
  {
    role: 'employer',
    label: 'EMPLOYER',
    title: 'Hire trusted local help',
    description: 'Find skilled workers and get your work done.',
    icon: BriefcaseBusiness,
    to: '/register/employer',
    accent: 'navy',
    features: [
      'Post work and find nearby talent',
      'Review skills, experience and availability',
      'Invite workers you trust',
    ],
    cta: 'Continue as employer',
  },
  {
    role: 'employee',
    label: 'EMPLOYEE',
    title: 'Find work near you',
    description: 'Discover nearby opportunities and grow your career.',
    icon: UserRound,
    to: '/register/employee',
    accent: 'teal',
    features: [
      'Create a skill-first worker profile',
      'Discover local jobs and projects',
      'Set your pay and availability',
    ],
    cta: 'Continue as employee',
  },
]

export default function Registration() {
  return (
    <div className="min-h-screen bg-cloud">
      <Navbar compact />

      <main className="container-x py-14 sm:py-20">
        <div className="mx-auto max-w-2xl text-center">
          <span className="eyebrow justify-center">Create your Servana account</span>
          <h1 className="mt-4 font-display text-4xl font-bold tracking-tight text-navy-900 sm:text-5xl">
            How will you use Servana?
          </h1>
          <p className="muted mx-auto mt-4 max-w-xl">
            Choose the profile that fits you best. You can set everything up in a few simple steps.
          </p>
        </div>

        <div className="mx-auto mt-12 grid max-w-5xl gap-6 lg:grid-cols-2">
          {options.map((option) => {
            const Icon = option.icon
            const isNavy = option.accent === 'navy'
            return (
              <article
                key={option.role}
                className={`group relative flex h-full flex-col overflow-hidden rounded-4xl border p-7 shadow-soft transition duration-300 hover:-translate-y-1 hover:shadow-lift sm:p-9 ${
                  isNavy
                    ? 'border-navy-800 bg-navy-900 text-white'
                    : 'border-teal-100 bg-white text-navy-900'
                }`}
              >
                <div
                  className={`absolute -right-20 -top-20 h-56 w-56 rounded-full blur-3xl ${
                    isNavy ? 'bg-teal-500/20' : 'bg-teal-100'
                  }`}
                  aria-hidden="true"
                />

                <div className="relative flex items-center justify-between">
                  <span
                    className={`flex h-14 w-14 items-center justify-center rounded-2xl ${
                      isNavy ? 'bg-teal-500/20 text-teal-300' : 'bg-teal-50 text-teal-700'
                    }`}
                  >
                    <Icon className="h-6 w-6" />
                  </span>
                  <span
                    className={`pill ${
                      isNavy ? 'bg-white/10 text-teal-200' : 'bg-teal-50 text-teal-700'
                    }`}
                  >
                    {isNavy ? <BriefcaseBusiness className="h-3 w-3" /> : <Sparkles className="h-3 w-3" />}
                    {option.label}
                  </span>
                </div>

                <h2 className="relative mt-7 font-display text-2xl font-bold">{option.title}</h2>
                <p className={`relative mt-2 text-sm ${isNavy ? 'text-white/60' : 'text-slate-500'}`}>
                  {option.description}
                </p>

                <ul className="relative mt-7 space-y-3">
                  {option.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-3 text-sm">
                      <span
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                          isNavy ? 'bg-teal-500/20 text-teal-300' : 'bg-teal-50 text-teal-700'
                        }`}
                      >
                        <Check className="h-3 w-3" />
                      </span>
                      <span className={isNavy ? 'text-white/75' : 'text-slate-600'}>{feature}</span>
                    </li>
                  ))}
                </ul>

                <Button
                  to={option.to}
                  size="lg"
                  variant={isNavy ? 'primary' : 'secondary'}
                  fullWidth
                  className="relative mt-9"
                >
                  {option.cta} <ArrowRight className="h-4 w-4" />
                </Button>
              </article>
            )
          })}
        </div>

        <div className="mx-auto mt-10 flex max-w-5xl flex-col items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white px-6 py-5 sm:flex-row">
          <p className="flex items-center gap-2 text-sm text-slate-500">
            <ShieldCheck className="h-4 w-4 text-teal-600" />
            Registration forms are validated and saved securely on Servana.
          </p>
          <p className="text-sm text-slate-500">
            Already have an account?{' '}
            <Link to="/login" className="font-bold text-teal-700 hover:text-teal-800">
              Log in
            </Link>
          </p>
        </div>
      </main>

      <Footer />
    </div>
  )
}
