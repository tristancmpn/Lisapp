import { AnimatePresence, motion } from 'motion/react'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { GameId } from './games/registry'
import { GameScreen } from './screens/GameScreen'
import { Home } from './screens/Home'
import { LevelMap } from './screens/LevelMap'
import { SettingsScreen } from './screens/SettingsScreen'
import { StatsScreen } from './screens/StatsScreen'

export type Route =
  | { name: 'home' }
  | { name: 'levels'; game: GameId }
  | { name: 'play'; game: GameId; level: number }
  | { name: 'settings' }
  | { name: 'stats' }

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

  /**
   * Picking a level from the list opened inside a game: drop the list and the old game,
   * open the chosen level in their place (so "back" still goes home).
   */
  const skipPop = useRef(0)
  const pickFromGame = useCallback((game: GameId, level: number) => {
    setDirection(-1)
    setStack((s) => [...s.slice(0, -2), { name: 'play', game, level }])
    skipPop.current++
    history.back()
  }, [])

  // Browser / Android back button.
  useEffect(() => {
    const onPop = () => {
      if (skipPop.current > 0) {
        skipPop.current--
        return
      }
      back()
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [back])

  const key = route.name === 'play' ? `play-${route.game}-${route.level}` : route.name === 'levels' ? `levels-${route.game}` : route.name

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
          style={{ position: 'absolute', inset: 0, zIndex: stack.length }}
        >
          {route.name === 'home' && <Home go={go} />}
          {route.name === 'settings' && <SettingsScreen back={() => history.back()} />}
          {route.name === 'stats' && <StatsScreen back={() => history.back()} />}
          {route.name === 'levels' && (
            <LevelMap
              game={route.game}
              go={(r) => {
                const prev = stack[stack.length - 2]
                if (r.name === 'play' && prev?.name === 'play' && prev.game === r.game) pickFromGame(r.game, r.level)
                else go(r)
              }}
              back={() => history.back()}
            />
          )}
          {route.name === 'play' && (
            <GameScreen
              game={route.game}
              level={route.level}
              back={() => history.back()}
              next={() => replace({ name: 'play', game: route.game, level: route.level + 1 })}
              openLevels={() => go({ name: 'levels', game: route.game })}
            />
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}
