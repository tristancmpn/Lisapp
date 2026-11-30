import { AnimatePresence, motion } from 'motion/react'
import { useCallback, useEffect, useState } from 'react'
import type { GameId } from './games/registry'
import { GameScreen } from './screens/GameScreen'
import { Home } from './screens/Home'
import { LevelMap } from './screens/LevelMap'

export type Route = { name: 'home' } | { name: 'levels'; game: GameId } | { name: 'play'; game: GameId; level: number }

const depth = (r: Route) => (r.name === 'home' ? 0 : r.name === 'levels' ? 1 : 2)

export default function App() {
  const [stack, setStack] = useState<Route[]>([{ name: 'home' }])
  const [direction, setDirection] = useState(1)
  const route = stack[stack.length - 1]

  const go = useCallback((next: Route) => {
    setDirection(1)
    setStack((s) => [...s, next])
    history.pushState(null, '')
  }, [])

  const back = useCallback(() => {
    setDirection(-1)
    setStack((s) => (s.length > 1 ? s.slice(0, -1) : s))
  }, [])

  /** Replace the current screen (e.g. "next level"). */
  const replace = useCallback((next: Route) => {
    setDirection(1)
    setStack((s) => [...s.slice(0, -1), next])
  }, [])

  // Browser / Android back button.
  useEffect(() => {
    const onPop = () => back()
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [back])

  const key = route.name === 'play' ? `play-${route.game}-${route.level}` : route.name === 'levels' ? `levels-${route.game}` : 'home'

  return (
    <div className="app">
      <AnimatePresence initial={false} custom={direction}>
        <motion.div
          key={key}
          custom={direction}
          variants={{
            enter: (d: number) => ({ x: d > 0 ? '100%' : '-30%', opacity: d > 0 ? 1 : 0.6 }),
            center: { x: 0, opacity: 1 },
            exit: (d: number) => ({ x: d > 0 ? '-30%' : '100%', opacity: d > 0 ? 0.6 : 1 }),
          }}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{ type: 'tween', ease: [0.32, 0.72, 0, 1], duration: 0.35 }}
          style={{ position: 'absolute', inset: 0, zIndex: depth(route) }}
        >
          {route.name === 'home' && <Home go={go} />}
          {route.name === 'levels' && <LevelMap game={route.game} go={go} back={() => history.back()} />}
          {route.name === 'play' && (
            <GameScreen
              game={route.game}
              level={route.level}
              back={() => history.back()}
              next={() => replace({ name: 'play', game: route.game, level: route.level + 1 })}
            />
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}
