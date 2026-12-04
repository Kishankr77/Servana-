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

    const finePointer = window.matchMedia('(pointer: fine)')
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    let x = 0
    let y = 0

    const handlePointerMove = (event) => {
      x = event.clientX
      y = event.clientY
      if (frame) return
      frame = window.requestAnimationFrame(() => {
        frame = 0
        node.style.setProperty('--pointer-x', `${(x / window.innerWidth) * 100}%`)
        node.style.setProperty('--pointer-y', `${(y / window.innerHeight) * 100}%`)
      })
    }

    const stopTracking = () => {
      window.removeEventListener('pointermove', handlePointerMove)
      if (frame) window.cancelAnimationFrame(frame)
      frame = 0
    }

    const updateTracking = () => {
      if (finePointer.matches && !reducedMotion.matches) {
        window.addEventListener('pointermove', handlePointerMove, { passive: true })
      } else {
        stopTracking()
        node.style.removeProperty('--pointer-x')
        node.style.removeProperty('--pointer-y')
      }
    }

    updateTracking()
    finePointer.addEventListener('change', updateTracking)
    reducedMotion.addEventListener('change', updateTracking)

    return () => {
      finePointer.removeEventListener('change', updateTracking)
      reducedMotion.removeEventListener('change', updateTracking)
      stopTracking()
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
