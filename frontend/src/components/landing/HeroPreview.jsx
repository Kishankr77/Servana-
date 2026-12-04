import { BadgeCheck, MapPin, ShieldCheck, Star, Users } from 'lucide-react'

import GlassCard from './GlassCard'
import ProfileAvatar from '../ProfileAvatar'

const chartHeights = [42, 68, 36, 82, 54, 74, 48, 64, 30, 58]

export default function HeroPreview({ workers }) {
  return (
    <div className="relative mx-auto w-full max-w-[540px] lg:max-w-none">
      <div
        className="pointer-events-none absolute -inset-10 -z-10 rounded-[3rem] bg-teal-400/10 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute left-1/2 top-1/2 -z-10 h-[118%] w-[118%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-teal-300/10"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute left-1/2 top-1/2 -z-10 h-[148%] w-[148%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/[0.04]"
        aria-hidden="true"
      />

      <GlassCard tilt className="relative rounded-[2rem] p-4 sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-teal-300/20 bg-teal-400/10 text-teal-300 shadow-[0_0_30px_-8px_rgba(45,212,191,0.6)]">
              <Users className="h-5 w-5" />
            </span>
            <div>
              <p className="font-display text-sm font-bold text-white sm:text-base">
                Nearby talent preview
              </p>
              <p className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-400">
                <MapPin className="h-3 w-3" />
                Sample area · Indiranagar, Bengaluru
              </p>
            </div>
          </div>
          <span className="pill shrink-0 border border-white/10 bg-white/[0.06] text-[10px] text-teal-200">
            Demo
          </span>
        </div>

        <div className="mt-5 space-y-2.5">
          {workers.slice(0, 3).map((worker) => (
            <div
              key={worker.id}
              className="flex items-center gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.035] p-3 transition duration-300 hover:border-teal-300/20 hover:bg-white/[0.06]"
            >
              <ProfileAvatar name={worker.name} tone={worker.tone} size="md" ring />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <p className="truncate text-sm font-bold text-white">{worker.name}</p>
                  {worker.verified && (
                    <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-teal-300" />
                  )}
                </div>
                <p className="truncate text-[11px] text-slate-400">{worker.profession}</p>
              </div>
              <span className="flex shrink-0 items-center gap-1 rounded-lg border border-amber-300/10 bg-amber-400/10 px-2 py-1 text-[11px] font-bold text-amber-200">
                <Star className="h-3 w-3 fill-current" />
                {worker.rating}
              </span>
            </div>
          ))}
        </div>

        <div className="mt-4 rounded-2xl border border-white/[0.07] bg-[#050a12]/55 p-4">
          <div className="flex items-center justify-between gap-3">
            <p className="flex items-center gap-2 text-xs font-semibold text-white/85">
              <MapPin className="h-3.5 w-3.5 text-teal-300" />
              Sample match radius
            </p>
            <span className="text-[10px] font-medium text-slate-500">3 km</span>
          </div>
          <div className="mt-4 flex h-12 items-end gap-1.5">
            {chartHeights.map((height, index) => (
              <span
                key={index}
                className="flex-1 rounded-t-full bg-gradient-to-t from-teal-500/15 to-teal-300/70"
                style={{ height: `${height}%` }}
              />
            ))}
          </div>
          <p className="mt-3 text-[10px] text-slate-500">
            Sample visualisation · no live location data
          </p>
        </div>
      </GlassCard>

      <div className="pointer-events-none absolute -right-4 -top-8 hidden animate-float-soft sm:block">
        <div className="glass-surface flex items-center gap-3 rounded-2xl px-4 py-3 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.9)]">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-teal-300/20 bg-teal-400/10 text-teal-300">
            <ShieldCheck className="h-4 w-4" />
          </span>
          <div>
            <p className="text-xs font-bold text-white">Verified profiles</p>
            <p className="text-[10px] text-slate-400">Demo badges</p>
          </div>
        </div>
      </div>

      <div className="pointer-events-none absolute -bottom-8 -left-4 hidden animate-float-soft-alt sm:block">
        <div className="glass-surface flex items-center gap-3 rounded-2xl px-4 py-3 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.9)]">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-amber-300/15 bg-amber-400/10 text-amber-200">
            <Star className="h-4 w-4 fill-current" />
          </span>
          <div>
            <p className="font-display text-lg font-bold leading-none text-white">4.9/5</p>
            <p className="mt-1 text-[10px] text-slate-400">Average demo rating</p>
          </div>
        </div>
      </div>
    </div>
  )
}
