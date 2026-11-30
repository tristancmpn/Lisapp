import { motion } from 'motion/react'
import { useMemo } from 'react'
import { mulberry32 } from '../lib/rng'

/** A short burst of confetti falling from the top of the screen. */
export function Confetti({ colors, count = 60 }: { colors: string[]; count?: number }) {
  const pieces = useMemo(() => {
    const rnd = mulberry32(count * 7919)
    return Array.from({ length: count }, (_, i) => ({
        id: i,
        left: rnd() * 100,
        delay: rnd() * 0.35,
        duration: 1.6 + rnd() * 1.2,
        rotate: (rnd() - 0.5) * 720,
        drift: (rnd() - 0.5) * 120,
        w: 6 + rnd() * 6,
        h: 8 + rnd() * 8,
        color: colors[i % colors.length],
        round: rnd() < 0.3,
      }))
  }, [colors, count])

  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none' }} aria-hidden="true">
      {pieces.map((p) => (
        <motion.span
          key={p.id}
          style={{
            position: 'absolute',
            top: -20,
            left: `${p.left}%`,
            width: p.w,
            height: p.round ? p.w : p.h,
            borderRadius: p.round ? '50%' : 2,
            background: p.color,
          }}
          initial={{ y: 0, x: 0, rotate: 0, opacity: 1 }}
          animate={{ y: '110vh', x: p.drift, rotate: p.rotate, opacity: [1, 1, 0.8] }}
          transition={{ delay: p.delay, duration: p.duration, ease: [0.2, 0.6, 0.4, 1] }}
        />
      ))}
    </div>
  )
}
