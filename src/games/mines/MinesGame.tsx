import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Bulb } from '../../components/Icons'
import type { GameProps } from '../types'
import { flood, generateMines, neighbours } from './logic'
import './mines.css'

export interface MinesSave {
  revealed: number[]
  flagged: number[]
}

const NUMBER_COLORS = ['', '#1976D2', '#388E3C', '#D32F2F', '#7B1FA2', '#FF8F00', '#0097A7', '#424242', '#9E9E9E']

const Flag = ({ size = 18 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
    <path d="M6 21V4" stroke="#1E2235" strokeWidth="2.2" strokeLinecap="round" />
    <path d="M6 4h12l-3 4.5L18 13H6z" fill="#E5484D" />
  </svg>
)

const Mine = ({ size = 18 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 2v4M12 18v4M2 12h4M18 12h4M4.9 4.9l2.8 2.8M16.3 16.3l2.8 2.8M4.9 19.1l2.8-2.8M16.3 7.7l2.8-2.8" stroke="#1E2235" strokeWidth="2" strokeLinecap="round" />
    <circle cx="12" cy="12" r="6" fill="#1E2235" />
    <circle cx="10" cy="10" r="1.6" fill="#fff" />
  </svg>
)

const Shovel = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M14 10l6-6M17 2l5 5" />
    <path d="M11.5 7.5l5 5-5.5 5.5a3.5 3.5 0 0 1-5 0l0 0a3.5 3.5 0 0 1 0-5z" />
  </svg>
)

export function MinesGame({ level, initial, paused, onChange, onWin, color, notify }: GameProps<MinesSave>) {
  const p = useMemo(() => generateMines(level), [level])
  const { cols, rows, mines, counts, total } = p
  const size = cols * rows
  type Board = { revealed: Uint8Array; flagged: Uint8Array }
  const fresh = (): Board => ({ revealed: new Uint8Array(size), flagged: new Uint8Array(size) })
  const [board, setBoard] = useState<Board>(() =>
    initial?.revealed?.length === size
      ? { revealed: Uint8Array.from(initial.revealed), flagged: Uint8Array.from(initial.flagged) }
      : fresh(),
  )
  const [mode, setMode] = useState<'dig' | 'flag'>('dig')
  const [boom, setBoom] = useState<number | null>(null)
  const { revealed, flagged } = board

  const started = revealed.some((v) => v)
  const won = useMemo(() => {
    for (let i = 0; i < size; i++) if (!mines[i] && !revealed[i]) return false
    return true
  }, [revealed, mines, size])
  const flagsLeft = total - flagged.reduce((a, b) => a + b, 0)

  const onWinRef = useRef(onWin)
  useLayoutEffect(() => {
    onWinRef.current = onWin
  }, [onWin])
  useEffect(() => {
    if (!won) return
    const t = setTimeout(() => onWinRef.current(), 900)
    return () => clearTimeout(t)
  }, [won])

  const save = (b: Board) => {
    setBoard(b)
    onChange({ revealed: Array.from(b.revealed), flagged: Array.from(b.flagged) })
  }

  const dig = (i: number) => {
    const r = revealed.slice()
    const f = flagged.slice()
    let targets = [i]
    if (revealed[i]) {
      // "Chord": tapping a number whose flags are all placed opens the other neighbours.
      const around = neighbours(i, cols, rows)
      const flags = around.filter((j) => f[j]).length
      if (!counts[i] || flags !== counts[i]) return
      targets = around.filter((j) => !f[j] && !r[j])
    } else if (f[i]) return
    for (const j of targets) {
      if (mines[j]) {
        setBoom(j)
        return
      }
      flood(j, counts, r, f, cols, rows)
    }
    save({ revealed: r, flagged: f })
  }

  const toggleFlag = (i: number) => {
    if (revealed[i]) return dig(i)
    const f = flagged.slice()
    f[i] = f[i] ? 0 : 1
    save({ revealed, flagged: f })
  }

  // Long press = flag, whatever the mode.
  const press = useRef<{ i: number; timer: number; long: boolean } | null>(null)
  const onPointerDown = (i: number) => {
    if (won || boom !== null || paused) return
    const timer = window.setTimeout(() => {
      if (press.current) {
        press.current.long = true
        toggleFlag(i)
      }
    }, 380)
    press.current = { i, timer, long: false }
  }
  const onPointerUp = (i: number) => {
    const s = press.current
    press.current = null
    if (!s) return
    clearTimeout(s.timer)
    if (s.long || s.i !== i) return
    if (!started && i !== p.start) return // the first tap must be on the highlighted cell
    if (mode === 'flag' && started) toggleFlag(i)
    else dig(i)
  }
  const cancel = () => {
    if (press.current) clearTimeout(press.current.timer)
    press.current = null
  }

  // "Case sûre": opens a cell without a mine, next to what's already open when possible
  // (that's where she's stuck), and makes it glow for a moment.
  const [hinted, setHinted] = useState<number | null>(null)
  useEffect(() => {
    if (hinted === null) return
    const t = setTimeout(() => setHinted(null), 1600)
    return () => clearTimeout(t)
  }, [hinted])
  const safeCell = () => {
    if (!started || won || boom !== null || paused) return
    const closed = (i: number) => !revealed[i] && !mines[i]
    const all = Array.from({ length: size }, (_, i) => i).filter(closed)
    const border = all.filter((i) => neighbours(i, cols, rows).some((j) => revealed[j]))
    const pool = border.length ? border : all
    if (!pool.length) return
    const i = pool[Math.floor(Math.random() * pool.length)]
    const r = revealed.slice()
    const f = flagged.slice()
    f[i] = 0
    flood(i, counts, r, f, cols, rows)
    save({ revealed: r, flagged: f })
    setHinted(i)
    notify?.('Case sûre ouverte')
  }

  const retry = () => {
    setBoom(null)
    save(fresh())
  }

  const lost = boom !== null
  const cellPx = `min(${Math.floor(100 / cols)}vw - 3px, ${Math.floor(440 / cols)}px)`

  return (
    <>
      <div className="mn-wrap">
        <div className="mn-info">
          <span>
            <Flag size={16} /> {flagsLeft}
          </span>
          {!started && <span className="mn-hint">Commence sur la case qui brille</span>}
        </div>
        <div
          className={`mn-board${lost ? ' is-lost' : ''}`}
          style={{ gridTemplateColumns: `repeat(${cols}, ${cellPx})`, gridAutoRows: cellPx, filter: paused ? 'blur(10px)' : undefined }}
          onContextMenu={(e) => e.preventDefault()}
        >
          {Array.from({ length: size }, (_, i) => {
            const isOpen = revealed[i] === 1
            const showMine = lost && mines[i] === 1
            const cls = ['mn-cell', isOpen ? 'is-open' : 'is-closed']
            if ((Math.floor(i / cols) + (i % cols)) % 2) cls.push('alt')
            if (!started && i === p.start) cls.push('is-start')
            if (i === boom) cls.push('is-boom')
            if (i === hinted) cls.push('is-hint')
            return (
              <button
                key={i}
                className={cls.join(' ')}
                onPointerDown={() => onPointerDown(i)}
                onPointerUp={() => onPointerUp(i)}
                onPointerLeave={cancel}
                onPointerCancel={cancel}
                aria-label={isOpen ? (counts[i] ? String(counts[i]) : 'vide') : flagged[i] ? 'drapeau' : 'case fermée'}
              >
                {isOpen && counts[i] > 0 && <span style={{ color: NUMBER_COLORS[counts[i]] }}>{counts[i]}</span>}
                {!isOpen && flagged[i] === 1 && !showMine && (
                  <motion.span initial={{ scale: 0, y: -6 }} animate={{ scale: 1, y: 0 }} className="mn-icon">
                    <Flag />
                  </motion.span>
                )}
                {showMine && (
                  <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: ((i * 37) % 10) / 25 }} className="mn-icon">
                    <Mine />
                  </motion.span>
                )}
                {won && mines[i] === 1 && (
                  <span className="mn-icon">
                    <Flag />
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </div>

      <div className="toolbar">
        <div className="segmented" role="group" aria-label="Outil" style={{ maxWidth: 320, margin: '0 auto' }}>
          <motion.span
            className="segmented__thumb"
            animate={{ left: mode === 'dig' ? 4 : 'calc(50% + 2px)' }}
            transition={{ type: 'spring', stiffness: 500, damping: 38 }}
          />
          <button aria-pressed={mode === 'dig'} onClick={() => setMode('dig')}>
            <Shovel />
            Creuser
          </button>
          <button aria-pressed={mode === 'flag'} onClick={() => setMode('flag')}>
            <Flag />
            Drapeau
          </button>
        </div>
        <button className="tool" onClick={safeCell} disabled={!started || won || lost}>
          <Bulb />
          Case sûre
        </button>
      </div>

      <AnimatePresence>
        {lost && (
          <motion.div className="overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ delay: 0.6 }}>
            <motion.div className="sheet" initial={{ y: 200 }} animate={{ y: 0 }} exit={{ y: 200 }} transition={{ delay: 0.6, type: 'spring', stiffness: 380, damping: 32 }}>
              <h2>Boum !</h2>
              <p className="sub">Pas de panique : la grille ne demande jamais de deviner. Retente ta chance !</p>
              <button className="primary-btn" style={{ background: color }} onClick={retry}>
                Réessayer
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
