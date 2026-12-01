const sizes = {
  xs: 'h-7 w-7 text-[10px]',
  sm: 'h-9 w-9 text-xs',
  md: 'h-11 w-11 text-sm',
  lg: 'h-16 w-16 text-lg',
  xl: 'h-24 w-24 text-2xl',
}

const tones = {
  navy: 'from-navy-700 to-navy-900',
  teal: 'from-teal-400 to-teal-700',
  violet: 'from-violet-400 to-violet-700',
  amber: 'from-amber-400 to-orange-600',
  rose: 'from-rose-400 to-rose-600',
  sky: 'from-sky-400 to-blue-600',
}

function getInitials(name = '') {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('')
}

export default function ProfileAvatar({
  name = 'User',
  src,
  size = 'md',
  tone = 'navy',
  ring = false,
  online = false,
  className = '',
}) {
  const shape = `relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full font-display font-bold text-white ${
    sizes[size] || sizes.md
  } ${ring ? 'ring-2 ring-white shadow-soft' : ''} ${className}`

  return (
    <span className={shape}>
      {src ? (
        <img src={src} alt={name} className="h-full w-full object-cover" />
      ) : (
        <span
          className={`flex h-full w-full items-center justify-center bg-gradient-to-br ${
            tones[tone] || tones.navy
          }`}
        >
          {getInitials(name)}
        </span>
      )}
      {online && (
        <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-white bg-teal-400" />
      )}
    </span>
  )
}
