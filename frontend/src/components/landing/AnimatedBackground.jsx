import { useEffect, useRef } from 'react'

// Deterministic particles keep the layout stable across renders and avoid
// hydration surprises if the landing page is ever rendered on the server.
const PARTICLES = Array.from({ length: 18 }, (_, index) => ({
  left: `${(index * 37 + 11) % 100}%`,
  top: `${(index * 53 + 7) % 100}%`,
  size: `${(index % 3) + 1}px`,
  delay: `${(index % 7) * -1.7}s`,
  duration: `${14 + (index % 6) * 4}s`,
}))

export default function AnimatedBackground() {
  const backgroundRef = useRef(null)

  useEffect(() => {
    const node = backgroundRef.current
    if (!node) return undefined

    const canTrackPointer =
      window.matchMedia('(pointer: fine)').matches &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (!canTrackPointer) return undefined

    let frame = 0

    const handlePointerMove = (event) => {
      if (frame) return
      frame = window.requestAnimationFrame(() => {
        frame = 0
        const x = (event.clientX / window.innerWidth) * 100
        const y = (event.clientY / window.innerHeight) * 100
        node.style.setProperty('--pointer-x', `${x}%`)
        node.style.setProperty('--pointer-y', `${y}%`)
      })
    }

    window.addEventListener('pointermove', handlePointerMove, { passive: true })

    return () => {
      window.removeEventListener('pointermove', handlePointerMove)
      if (frame) window.cancelAnimationFrame(frame)
    }
  }, [])

  return (
    <div ref={backgroundRef} className="landing-bg" aria-hidden="true">
      <div className="landing-bg__base" />
      <div className="landing-bg__aurora landing-bg__aurora--a" />
      <div className="landing-bg__aurora landing-bg__aurora--b" />
      <div className="landing-bg__aurora landing-bg__aurora--c" />
      <div className="landing-bg__mesh" />
      <div className="landing-bg__grid" />
      <div className="landing-bg__noise" />
      <div className="landing-bg__spotlight" />

      <div className="landing-bg__particles">
        {PARTICLES.map((particle, index) => (
          <span
            key={index}
            className="landing-particle"
            style={{
              left: particle.left,
              top: particle.top,
              '--size': particle.size,
              '--delay': particle.delay,
              '--duration': particle.duration,
            }}
          />
        ))}
      </div>

      <div className="landing-bg__vignette" />
    </div>
  )
}
