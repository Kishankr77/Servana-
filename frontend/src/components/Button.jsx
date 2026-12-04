import { Link } from 'react-router-dom'

const variants = {
  primary:
    'bg-teal-600 text-white shadow-glow hover:bg-teal-700 focus-visible:outline-teal-600',
  secondary:
    'bg-navy-900 text-white shadow-soft hover:bg-navy-800 focus-visible:outline-navy-800',
  outline:
    'border border-slate-200 bg-white text-navy-800 hover:border-teal-400 hover:text-teal-700 focus-visible:outline-teal-500',
  ghost: 'text-navy-700 hover:bg-slate-100 focus-visible:outline-slate-400',
  light:
    'bg-white/10 text-white ring-1 ring-inset ring-white/25 hover:bg-white/20 focus-visible:outline-white',
  soft: 'bg-teal-50 text-teal-700 hover:bg-teal-100 focus-visible:outline-teal-500',
  premium:
    'bg-gradient-to-r from-teal-400 via-teal-300 to-cyan-300 text-[#031014] shadow-[0_0_40px_-10px_rgba(45,212,191,0.65)] hover:brightness-110 hover:shadow-[0_0_55px_-8px_rgba(45,212,191,0.8)] focus-visible:outline-teal-300',
  glass:
    'border border-white/15 bg-white/[0.06] text-white backdrop-blur-md hover:border-teal-300/35 hover:bg-white/[0.1] focus-visible:outline-teal-300',
}

const sizes = {
  sm: 'h-9 px-3.5 text-[13px]',
  md: 'h-11 px-5 text-sm',
  lg: 'h-12 px-6 text-[15px]',
}

export default function Button({
  as: Component = 'button',
  to,
  href,
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  className = '',
  children,
  ...props
}) {
  const classes = [
    'inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-all duration-200 active:scale-[0.985] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60',
    variants[variant] || variants.primary,
    sizes[size] || sizes.md,
    fullWidth ? 'w-full' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  if (to) {
    return (
      <Link to={to} className={classes} {...props}>
        {children}
      </Link>
    )
  }

  if (href) {
    return (
      <a href={href} className={classes} {...props}>
        {children}
      </a>
    )
  }

  return (
    <Component className={classes} {...props}>
      {children}
    </Component>
  )
}
