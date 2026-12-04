import { AnimatePresence, motion } from 'motion/react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Back, Clock, Levels, Pause, Play } from '../components/Icons'
import { Confetti } from '../components/Confetti'
import { MODULES } from '../games'
import { fullName, gameById, type GameId } from '../games/registry'
import { addPlayTime, addXp, clearInProgress, getSave, inProgress, isDone, progressOf, recordWin, saveInProgress, settingsOf, useSave } from '../lib/store'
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
  const [confirmRestart, setConfirmRestart] = useState(false)
  const [toast, setToast] = useState<{ id: number; text: string; xp?: number; levelUp?: number | null } | null>(null)
  const { showTimer } = settingsOf(useSave())
  const elapsedRef = useRef(elapsed)
  /** Time actually spent on this screen, for the stats. */
  const played = useRef(0)
  useEffect(() => {
    elapsedRef.current = elapsed
  }, [elapsed])

  // Timer: runs while playing, stops when paused, won, or the app goes to the background.
  useEffect(() => {
    if (paused || win || confirmRestart) return
    let last = performance.now()
    const id = setInterval(() => {
      if (document.hidden) {
        last = performance.now()
        return
      }
      const now = performance.now()
      played.current += now - last
      setElapsed((e) => e + (now - last))
      last = now
    }, 250)
    return () => clearInterval(id)
  }, [paused, win, confirmRestart])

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
      addPlayTime(game, played.current)
      played.current = 0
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
    setConfirmRestart(false)
    setAttempt((a) => a + 1)
  }

  const askRestart = useCallback(
    (force?: boolean) => {
      if (force || MODULES[game].quickRestart) restart()
      else setConfirmRestart(true)
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [game, level],
  )

  // XP earned mid-game (2048 milestones).
  const reward = useCallback(
    (xp: number, text: string) => {
      const before = playerLevel(getSave().xp).level
      addXp(game, xp)
      const after = playerLevel(getSave().xp).level
      setToast({ id: Date.now(), text, xp, levelUp: after > before ? after : null })
    },
    [game],
  )
  const notify = useCallback((text: string) => setToast({ id: Date.now(), text }), [])
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 2600)
    return () => clearTimeout(t)
  }, [toast])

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
          {meta.endless ? (
            <strong>{meta.name}</strong>
          ) : (
            <>
              <strong>
                {meta.unit} {level}
              </strong>
              <span>{fullName(meta)}</span>
            </>
          )}
        </div>
        <div style={{ display: 'flex', width: 88, justifyContent: 'flex-end' }}>
          {!meta.endless && (
            <button className="icon-btn" aria-label="Choisir un niveau" onClick={openLevels} disabled={!!win}>
              <Levels />
            </button>
          )}
          <button className="icon-btn" aria-label="Pause" onClick={() => setPaused(true)} disabled={!!win}>
            <Pause />
          </button>
        </div>
      </div>

      {!meta.endless && (
        <div className="stats">
          {showTimer && (
            <span>
              <Clock />
              {fmt(elapsed)}
            </span>
          )}
          <span>{subtitle}</span>
        </div>
      )}

      <Game
        key={attempt}
        level={level}
        initial={attempt === 0 ? resume?.data : undefined}
        paused={paused}
        onChange={onChange}
        onWin={onWin}
        color={meta.color}
        restart={askRestart}
        reward={reward}
        notify={notify}
      />

      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            className="toast"
            initial={{ opacity: 0, y: -16, x: '-50%' }}
            animate={{ opacity: 1, y: 0, x: '-50%' }}
            exit={{ opacity: 0, y: -16, x: '-50%' }}
          >
            <strong>{toast.text}</strong>
            {toast.xp !== undefined && <span style={{ color: meta.color }}>+{toast.xp} XP</span>}
            {toast.levelUp && <span className="toast__lvl">Tu passes niveau {toast.levelUp} !</span>}
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {paused && !win && !confirmRestart && (
          <motion.div className="overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div className="sheet" initial={{ y: 80 }} animate={{ y: 0 }} exit={{ y: 80 }} transition={{ type: 'spring', stiffness: 420, damping: 36 }}>
              <h2>Pause</h2>
              <p className="sub">{meta.endless ? meta.name : `${fullName(meta)} · ${meta.unit} ${level}${showTimer ? ` · ${fmt(elapsed)}` : ''}`}</p>
              <button className="primary-btn" style={{ background: meta.color }} onClick={() => setPaused(false)}>
                <Play size={18} />
                Reprendre
              </button>
              <button className="secondary-btn" onClick={() => (meta.endless ? setConfirmRestart(true) : restart())}>
                {meta.endless ? 'Nouvelle partie' : 'Recommencer le niveau'}
              </button>
              <button className="secondary-btn" onClick={back}>
                Quitter
              </button>
            </motion.div>
          </motion.div>
        )}

        {confirmRestart && !win && (
          <motion.div className="overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setConfirmRestart(false)}>
            <motion.div
              className="sheet"
              initial={{ y: 80 }}
              animate={{ y: 0 }}
              exit={{ y: 80 }}
              transition={{ type: 'spring', stiffness: 420, damping: 36 }}
              onClick={(e) => e.stopPropagation()}
            >
              <h2>{meta.endless ? 'Nouvelle partie ?' : 'Recommencer ?'}</h2>
              <p className="sub">{meta.endless ? 'La partie en cours sera perdue.' : 'Ta grille sera effacée et le chrono remis à zéro.'}</p>
              <button className="primary-btn" style={{ background: meta.color }} onClick={restart}>
                {meta.endless ? 'Nouvelle partie' : 'Recommencer'}
              </button>
              <button className="secondary-btn" onClick={() => setConfirmRestart(false)}>
                Continuer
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
