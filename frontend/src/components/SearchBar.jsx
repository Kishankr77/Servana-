import { useEffect, useState } from 'react'
import { ArrowRight, Hash, MapPin, Search } from 'lucide-react'

export default function SearchBar({
  onSearch,
  initialValues = {},
  compact = false,
  variant = 'default',
  className = '',
}) {
  const [values, setValues] = useState({
    skill: initialValues.skill || '',
    location: initialValues.location || '',
    pincode: initialValues.pincode || '',
  })

  useEffect(() => {
    setValues((current) => ({
      ...current,
      skill: initialValues.skill || '',
      location: initialValues.location || '',
      pincode: initialValues.pincode || '',
    }))
  }, [initialValues.skill, initialValues.location, initialValues.pincode])

  const update = (event) => {
    setValues((current) => ({ ...current, [event.target.name]: event.target.value }))
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    if (onSearch) {
      onSearch(values)
    }
  }

  const isLanding = variant === 'landing'

  const fields = [
    {
      name: 'skill',
      label: 'Skill or profession',
      placeholder: isLanding ? 'Skill or profession' : 'e.g. Electrician, tutor, delivery',
      icon: Search,
    },
    {
      name: 'location',
      label: 'Location',
      placeholder: isLanding ? 'Area or city' : 'Area, city or neighbourhood',
      icon: MapPin,
    },
    {
      name: 'pincode',
      label: 'PIN code',
      placeholder: isLanding ? 'PIN code' : 'e.g. 560038',
      icon: Hash,
    },
  ]

  return (
    <form
      onSubmit={handleSubmit}
      className={
        isLanding
          ? `grid grid-cols-1 gap-2 rounded-2xl border border-white/10 bg-[#0b1929]/70 p-2.5 shadow-[0_24px_80px_-30px_rgba(0,0,0,0.9)] backdrop-blur-xl sm:grid-cols-3 ${className}`
          : `rounded-2xl bg-white p-2.5 shadow-lift ring-1 ring-navy-900/5 ${
              compact ? 'flex flex-col gap-2.5 md:flex-row md:items-center' : ''
            } ${className}`
      }
    >
      {fields.map((field) => {
        const Icon = field.icon
        return (
          <label
            key={field.name}
            className={
              isLanding
                ? 'relative flex min-w-0 items-center gap-3 rounded-xl border border-white/[0.06] px-3 py-3 transition focus-within:border-teal-300/20 focus-within:bg-white/[0.05]'
                : `relative flex min-w-0 flex-1 items-center gap-3 rounded-xl px-3 py-2.5 transition focus-within:bg-slate-50 ${
                    compact ? 'border border-slate-200 md:border-transparent' : ''
                  }`
            }
          >
            <Icon
              className={`h-[18px] w-[18px] shrink-0 ${isLanding ? 'text-teal-300' : 'text-teal-600'}`}
              aria-hidden="true"
            />
            <span className="sr-only">{field.label}</span>
            <input
              type="text"
              inputMode={field.name === 'pincode' ? 'numeric' : undefined}
              autoComplete={field.name === 'pincode' ? 'postal-code' : undefined}
              name={field.name}
              value={values[field.name]}
              onChange={update}
              placeholder={field.placeholder}
              className={`w-full min-w-0 bg-transparent text-sm outline-none ${
                isLanding
                  ? 'text-white placeholder:text-slate-500'
                  : 'text-navy-900 placeholder:text-slate-400'
              }`}
            />
          </label>
        )
      })}

      <button
        type="submit"
        className={
          isLanding
            ? 'inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-teal-400 via-teal-300 to-cyan-300 px-6 text-sm font-bold text-[#031014] shadow-[0_0_35px_-10px_rgba(45,212,191,0.7)] transition hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-300 sm:col-span-3'
            : 'inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-navy-900 px-6 text-sm font-semibold text-white transition hover:bg-navy-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-800 sm:h-auto'
        }
      >
        <Search className="h-4 w-4" />
        Search
        <ArrowRight className="hidden h-4 w-4 opacity-60 sm:block" />
      </button>
    </form>
  )
}
