export default function SectionHeading({
  eyebrow,
  title,
  description,
  action,
  align = 'left',
  className = '',
}) {
  const centered = align === 'center'

  return (
    <div
      className={`flex flex-col gap-6 ${
        centered ? 'items-center text-center' : 'sm:flex-row sm:items-end sm:justify-between'
      } ${className}`}
    >
      <div className={centered ? 'mx-auto max-w-2xl' : 'max-w-2xl'}>
        <span className={`eyebrow-dark ${centered ? 'justify-center' : ''}`}>{eyebrow}</span>
        <h2 className="mt-4 font-display text-3xl font-bold leading-[1.12] tracking-[-0.02em] text-white text-balance sm:text-4xl lg:text-[2.75rem]">
          {title}
        </h2>
        {description && (
          <p
            className={`mt-4 text-sm leading-7 text-slate-300/80 sm:text-base ${
              centered ? 'mx-auto max-w-xl' : 'max-w-xl'
            }`}
          >
            {description}
          </p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  )
}
