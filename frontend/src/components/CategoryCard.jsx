import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'

const tones = {
  teal: 'bg-teal-50 text-teal-700 group-hover:bg-teal-100',
  navy: 'bg-navy-50 text-navy-700 group-hover:bg-navy-100',
  amber: 'bg-amber-50 text-amber-700 group-hover:bg-amber-100',
  sky: 'bg-sky-50 text-sky-700 group-hover:bg-sky-100',
  violet: 'bg-violet-50 text-violet-700 group-hover:bg-violet-100',
  rose: 'bg-rose-50 text-rose-700 group-hover:bg-rose-100',
}

export default function CategoryCard({ category, to }) {
  const Icon = category.icon

  return (
    <Link
      to={to || `/employer/find-workers?category=${encodeURIComponent(category.title)}`}
      className="group card flex flex-col p-6 transition duration-300 hover:-translate-y-1 hover:border-teal-200 hover:shadow-lift"
    >
      <div className="flex items-start justify-between gap-4">
        <span
          className={`flex h-12 w-12 items-center justify-center rounded-2xl transition ${
            tones[category.tone] || tones.teal
          }`}
        >
          <Icon className="h-5 w-5" />
        </span>
        <ArrowUpRight className="h-5 w-5 text-slate-300 transition group-hover:text-teal-600" />
      </div>
      <h3 className="mt-5 font-display text-[17px] font-bold text-navy-900">{category.title}</h3>
      <p className="muted mt-2 flex-1">{category.description}</p>
      <p className="mt-5 text-xs font-semibold text-teal-700">{category.count}</p>
    </Link>
  )
}
