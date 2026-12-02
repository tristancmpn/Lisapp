import { AnimatePresence, motion } from 'motion/react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Back, Clock, Levels, Pause, Play } from '../components/Icons'
import { Confetti } from '../components/Confetti'
import { MODULES } from '../games'
import { gameById, type GameId } from '../games/registry'
import { clearInProgress, getSave, inProgress, isDone, progressOf, recordWin, saveInProgress } from '../lib/store'
import { playerLevel } from '../lib/xp'

const fmt = (ms: number) => {
  const s = Math.floor(ms / 1000)
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = String(s % 60).padStart(2, '0')
  return h ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${String(m).padStart(2, '0')}:${sec}`
}

interface WinInfo {
  time: number
  xp: number
  record: boolean
  levelUp: number | null
}

export function GameScreen({
  game,
  level,
  back,
  next,
  openLevels,
}: {
  game: GameId
  level: number
  back: () => void
  next: () => void
  openLevels: () => void
}) {
  const meta = gameById(game)
  const progress = progressOf(getSave(), game)
  const resume = inProgress(progress, level)
  const [attempt, setAttempt] = useState(0)
  const [elapsed, setElapsed] = useState(resume?.elapsed ?? 0)
  const [paused, setPaused] = useState(false)
  const [win, setWin] = useState<WinInfo | null>(null)
  const elapsedRef = useRef(elapsed)
  useEffect(() => {
    elapsedRef.current = elapsed
  }, [elapsed])

  // Timer: runs while playing, stops when paused, won, or the app goes to the background.
  useEffect(() => {
    if (paused || win) return
    let last = performance.now()
    const id = setInterval(() => {
      if (document.hidden) {
        last = performance.now()
        return
      }
      const now = performance.now()
      setElapsed((e) => e + (now - last))
      last = now
    }, 250)
    return () => clearInterval(id)
  }, [paused, win])

  useEffect(() => {
    const onHide = () => document.hidden && setPaused(true)
    document.addEventListener('visibilitychange', onHide)
    return () => document.removeEventListener('visibilitychange', onHide)
  }, [])

  const lastData = useRef<unknown>(resume?.data)
  const wonRef = useRef(false)
  const onChange = useCallback(
    (data: unknown) => {
      lastData.current = data
      saveInProgress(game, level, data, elapsedRef.current)
    },
    [game, level],
  )

  // Leaving the screen (back, level list…) keeps the time spent so far.
  useEffect(
    () => () => {
      if (!wonRef.current && lastData.current !== undefined) saveInProgress(game, level, lastData.current, elapsedRef.current)
    },
    [game, level],
  )

  const onWin = useCallback(() => {
    const before = getSave()
    const p = progressOf(before, game)
    const replay = isDone(p, meta, level)
    const base = MODULES[game].xp(level)
    const xp = replay ? Math.ceil(base / 4) : base
    const prevBest = p.best[level]
    const time = elapsedRef.current
    const lvlBefore = playerLevel(before.xp).level
    wonRef.current = true
    recordWin(game, level, time, xp)
    const lvlAfter = playerLevel(getSave().xp).level
    setWin({ time, xp, record: prevBest !== undefined && time < prevBest, levelUp: lvlAfter > lvlBefore ? lvlAfter : null })
  }, [game, level, meta])

  const restart = () => {
    clearInProgress(game, level)
    lastData.current = undefined
    setElapsed(0)
    setPaused(false)
    setAttempt((a) => a + 1)
  }

  const mod = MODULES[game]
  const Game = mod.Component
  const subtitle = mod.subtitle(level)

  return (
    <div className="screen screen--white">
      <div className="topbar">
        <div style={{ display: 'flex', width: 88 }}>
          <button className="icon-btn" aria-label="Retour" onClick={back}>
            <Back />
          </button>
        </div>
        <div className="topbar__title">
          <strong>
            {meta.unit} {level}
          </strong>
          <span>{meta.name}</span>
        </div>
        <div style={{ display: 'flex' }}>
          <button className="icon-btn" aria-label="Choisir un niveau" onClick={openLevels} disabled={!!win}>
            <Levels />
          </button>
          <button className="icon-btn" aria-label="Pause" onClick={() => setPaused(true)} disabled={!!win}>
            <Pause />
          </button>
        </div>
      </div>

      <div className="stats">
        <span>
          <Clock />
          {fmt(elapsed)}
        </span>
        <span>{subtitle}</span>
      </div>

      <Game
        key={attempt}
        level={level}
        initial={attempt === 0 ? resume?.data : undefined}
        paused={paused}
        onChange={onChange}
        onWin={onWin}
        color={meta.color}
      />

      <AnimatePresence>
        {paused && !win && (
          <motion.div className="overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div className="sheet" initial={{ y: 80 }} animate={{ y: 0 }} exit={{ y: 80 }} transition={{ type: 'spring', stiffness: 420, damping: 36 }}>
              <h2>Pause</h2>
              <p className="sub">
                {meta.name} · {meta.unit} {level} · {fmt(elapsed)}
              </p>
              <button className="primary-btn" style={{ background: meta.color }} onClick={() => setPaused(false)}>
                <Play size={18} />
                Reprendre
              </button>
              <button className="secondary-btn" onClick={restart}>
                Recommencer le niveau
              </button>
              <button className="secondary-btn" onClick={back}>
                Quitter
              </button>
            </motion.div>
          </motion.div>
        )}

        {win && (
          <motion.div className="overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <motion.div className="sheet" initial={{ y: 200 }} animate={{ y: 0 }} transition={{ type: 'spring', stiffness: 380, damping: 30 }}>
              <h2>Bravo !</h2>
              <p className="sub">
                {meta.unit} {level} terminé
              </p>
              {win.levelUp && <span className="levelup">Tu passes niveau {win.levelUp} !</span>}
              <div className="sheet__stats">
                <div className="sheet__stat">
                  <strong>{fmt(win.time)}</strong>
                  <span>{win.record ? 'Nouveau record' : 'Temps'}</span>
                </div>
                <div className="sheet__stat">
                  <strong style={{ color: meta.color }}>+{win.xp}</strong>
                  <span>XP</span>
                </div>
              </div>
              {(!meta.maxLevel || level < meta.maxLevel) && (
                <button className="primary-btn" style={{ background: meta.color }} onClick={next}>
                  {meta.unit} suivant
                </button>
              )}
              <button className="secondary-btn" onClick={back}>
                Retour
              </button>
            </motion.div>
            <Confetti colors={[meta.color, '#3B6FE0', '#FFC53D', '#16A36B', '#8B5CF6']} />

          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
