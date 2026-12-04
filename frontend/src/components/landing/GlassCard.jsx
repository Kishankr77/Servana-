import { useEffect, useRef } from 'react'

export default function GlassCard({
  as: Tag = 'div',
  tilt = false,
  spotlight = true,
  className = '',
  onPointerEnter,
  onPointerMove,
  onPointerLeave,
  children,
  ...props
}) {
  const rectRef = useRef(null)
  const tiltEnabledRef = useRef(false)

  useEffect(() => {
    tiltEnabledRef.current =
      tilt &&
      window.matchMedia('(pointer: fine)').matches &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  }, [tilt])

  const handlePointerEnter = (event) => {
    rectRef.current = event.currentTarget.getBoundingClientRect()
    onPointerEnter?.(event)
  }

  const handlePointerMove = (event) => {
    const node = event.currentTarget
    const rect = rectRef.current || node.getBoundingClientRect()
    if (!rect.width || !rect.height) return

    const x = event.clientX - rect.left
    const y = event.clientY - rect.top

    if (spotlight) {
      node.style.setProperty('--mx', `${x}px`)
      node.style.setProperty('--my', `${y}px`)
    }

    if (tiltEnabledRef.current) {
      const rotateX = ((y / rect.height) - 0.5) * -4
      const rotateY = ((x / rect.width) - 0.5) * 4
      node.style.transform = `perspective(900px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translateY(-2px)`
    }

    onPointerMove?.(event)
  }

  const handlePointerLeave = (event) => {
    event.currentTarget.style.transform = ''
    rectRef.current = null
    onPointerLeave?.(event)
  }

  return (
    <Tag
      className={`glass-card ${className}`}
      onPointerEnter={handlePointerEnter}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      {...props}
    >
      {children}
    </Tag>
  )
}
