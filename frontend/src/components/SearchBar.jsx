import { useEffect, useState } from 'react'
import { ArrowRight, Hash, MapPin, Search } from 'lucide-react'

export default function SearchBar({
  onSearch,
  initialValues = {},
  compact = false,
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

  const fields = [
    {
      name: 'skill',
      label: 'Skill or profession',
      placeholder: 'e.g. Electrician, tutor, delivery',
      icon: Search,
    },
    {
      name: 'location',
      label: 'Location',
      placeholder: 'Area, city or neighbourhood',
      icon: MapPin,
    },
    {
      name: 'pincode',
      label: 'PIN code',
      placeholder: 'e.g. 560038',
      icon: Hash,
    },
  ]

  return (
    <form
      onSubmit={handleSubmit}
      className={`rounded-2xl bg-white p-2.5 shadow-lift ring-1 ring-navy-900/5 ${
        compact ? 'flex flex-col gap-2.5 md:flex-row md:items-center' : ''
      } ${className}`}
    >
      {fields.map((field) => {
        const Icon = field.icon
        return (
          <label
            key={field.name}
            className={`relative flex min-w-0 flex-1 items-center gap-3 rounded-xl px-3 py-2.5 transition focus-within:bg-slate-50 ${
              compact ? 'border border-slate-200 md:border-transparent' : ''
            }`}
          >
            <Icon className="h-[18px] w-[18px] shrink-0 text-teal-600" aria-hidden="true" />
            <span className="sr-only">{field.label}</span>
            <input
              type="text"
              name={field.name}
              value={values[field.name]}
              onChange={update}
              placeholder={field.placeholder}
              className="w-full min-w-0 bg-transparent text-sm text-navy-900 outline-none placeholder:text-slate-400"
            />
          </label>
        )
      })}

      <button
        type="submit"
        className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-navy-900 px-6 text-sm font-semibold text-white transition hover:bg-navy-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-800 sm:h-auto"
      >
        <Search className="h-4 w-4" />
        Search
        <ArrowRight className="hidden h-4 w-4 opacity-60 sm:block" />
      </button>
    </form>
  )
}
