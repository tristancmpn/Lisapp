import { AnimatePresence, motion } from 'motion/react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Back, Clock, Pause, Play } from '../components/Icons'
import { Confetti } from '../components/Confetti'
import { generateNonogram, nonogramXp } from '../games/nonogram/generator'
import { NonogramGame } from '../games/nonogram/NonogramGame'
import { gameById, type GameId } from '../games/registry'
import { clearInProgress, getSave, progressOf, recordWin, saveInProgress } from '../lib/store'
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

export function GameScreen({ game, level, back, next }: { game: GameId; level: number; back: () => void; next: () => void }) {
  const meta = gameById(game)
  const progress = progressOf(getSave(), game)
  const resume = progress.saved?.level === level ? progress.saved : undefined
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

  const onChange = useCallback(
    (data: unknown) => {
      saveInProgress(game, level, data, elapsedRef.current)
    },
    [game, level],
  )

  const onWin = useCallback(() => {
    const before = getSave()
    const p = progressOf(before, game)
    const replay = level < p.unlocked
    const base = game === 'nonogram' ? nonogramXp(level) : 10
    const xp = replay ? Math.ceil(base / 4) : base
    const prevBest = p.best[level]
    const time = elapsedRef.current
    const lvlBefore = playerLevel(before.xp).level
    recordWin(game, level, time, xp)
    const lvlAfter = playerLevel(getSave().xp).level
    setWin({ time, xp, record: prevBest !== undefined && time < prevBest, levelUp: lvlAfter > lvlBefore ? lvlAfter : null })
  }, [game, level])

  const restart = () => {
    clearInProgress(game)
    setElapsed(0)
    setPaused(false)
    setAttempt((a) => a + 1)
  }

  const subtitle = game === 'nonogram' ? `${generateNonogram(level).size} × ${generateNonogram(level).size}` : ''

  return (
    <div className="screen screen--white">
      <div className="topbar">
        <button className="icon-btn" aria-label="Retour" onClick={back}>
          <Back />
        </button>
        <div className="topbar__title">
          <strong>
            {meta.unit} {level}
          </strong>
          <span>{meta.name}</span>
        </div>
        <button className="icon-btn" aria-label="Pause" onClick={() => setPaused(true)} disabled={!!win}>
          <Pause />
        </button>
      </div>

      <div className="stats">
        <span>
          <Clock />
          {fmt(elapsed)}
        </span>
        <span>{subtitle}</span>
      </div>

      {game === 'nonogram' && (
        <NonogramGame
          key={attempt}
          level={level}
          initial={attempt === 0 ? (resume?.data as never) : undefined}
          paused={paused}
          onChange={onChange}
          onWin={onWin}
          color={meta.color}
        />
      )}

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
              <button className="primary-btn" style={{ background: meta.color }} onClick={next}>
                {meta.unit} suivant
              </button>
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
