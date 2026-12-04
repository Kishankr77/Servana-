import { Link } from 'react-router-dom'

export default function Logo({ light = false, compact = false, to = '/', landing = false, mark = false }) {
  const useMark = mark || landing

  return (
    <Link to={to} className="group inline-flex items-center gap-2.5" aria-label="Servana home">
      <img
        src={useMark ? '/logo-mark.png' : '/logo.png'}
        alt="Servana logo"
        className={
          useMark
            ? 'h-10 w-auto object-contain drop-shadow-[0_6px_18px_rgba(45,212,191,0.16)] transition-transform duration-300 group-hover:-rotate-3'
            : 'h-9 w-9 rounded-xl shadow-soft transition-transform duration-300 group-hover:-rotate-6'
        }
      />
      <span className="flex flex-col leading-none">
        <span
          className={`font-display text-lg font-extrabold tracking-[0.16em] ${
            light ? 'text-white' : 'text-navy-900'
          }`}
        >
          SERV<span className="text-teal-500">ANA</span>
        </span>
        {!compact && (
          <span
            className={`mt-1 text-[8px] font-semibold uppercase tracking-[0.19em] ${
              light ? 'text-white/50' : 'text-slate-400'
            }`}
          >
            Local. Trusted. Together.
          </span>
        )}
      </span>
    </Link>
  )
}
