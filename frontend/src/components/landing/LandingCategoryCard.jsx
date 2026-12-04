import { ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'

import GlassCard from './GlassCard'

const accents = {
  teal: 'border-teal-300/20 bg-gradient-to-br from-teal-400/20 to-cyan-400/5 text-teal-300',
  navy: 'border-blue-300/20 bg-gradient-to-br from-blue-400/20 to-indigo-400/5 text-blue-300',
  amber: 'border-amber-300/20 bg-gradient-to-br from-amber-400/20 to-orange-400/5 text-amber-300',
  sky: 'border-sky-300/20 bg-gradient-to-br from-sky-400/20 to-blue-400/5 text-sky-300',
  violet: 'border-violet-300/20 bg-gradient-to-br from-violet-400/20 to-purple-400/5 text-violet-300',
  rose: 'border-rose-300/20 bg-gradient-to-br from-rose-400/20 to-pink-400/5 text-rose-300',
}

export default function LandingCategoryCard({ category, index = 0, to }) {
  const Icon = category.icon

  return (
    <GlassCard
      as={Link}
      to={to || `/employer/find-workers?category=${encodeURIComponent(category.title)}`}
      className="group flex h-full flex-col rounded-3xl p-6 hover:-translate-y-1"
    >
      <div className="flex items-start justify-between gap-4">
        <span
          className={`flex h-12 w-12 items-center justify-center rounded-2xl border transition duration-300 group-hover:scale-105 ${
            accents[category.tone] || accents.teal
          }`}
        >
          <Icon className="h-5 w-5" />
        </span>
        <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">
          0{index + 1}
        </span>
      </div>

      <h3 className="mt-6 font-display text-[17px] font-bold text-white">{category.title}</h3>
      <p className="mt-2 flex-1 text-sm leading-6 text-slate-400">{category.description}</p>

      <div className="mt-6 flex items-center justify-between border-t border-white/[0.06] pt-4">
        <span className="text-[11px] font-medium text-slate-500">{category.count}</span>
        <span className="flex items-center gap-1.5 text-xs font-semibold text-teal-300 transition-all duration-300 group-hover:gap-2.5">
          Explore
          <ArrowUpRight className="h-3.5 w-3.5" />
        </span>
      </div>
    </GlassCard>
  )
}
