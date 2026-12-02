import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Undo } from '../../components/Icons'
import type { GameProps } from '../types'
import { canMove, initialTiles, levelSpec, reserveIds, slide, spawn, type Dir, type Tile } from './logic'
import './g2048.css'

export interface G2048Save {
  tiles: Tile[]
  spawns: number
  score: number
}

interface State extends G2048Save {
  over: boolean
}

/** Our own warm palette: peach → orange → gold → purple. */
const TILE_STYLE: Record<number, { bg: string; fg: string }> = {
  2: { bg: '#FFF4E8', fg: '#7A4B2A' },
  4: { bg: '#FFE6CC', fg: '#7A4B2A' },
  8: { bg: '#FFC48A', fg: '#ffffff' },
  16: { bg: '#FFA45C', fg: '#ffffff' },
  32: { bg: '#FF8247', fg: '#ffffff' },
  64: { bg: '#F45D36', fg: '#ffffff' },
  128: { bg: '#F7CB4D', fg: '#ffffff' },
  256: { bg: '#F3BB2E', fg: '#ffffff' },
  512: { bg: '#EAA914', fg: '#ffffff' },
  1024: { bg: '#C77DDB', fg: '#ffffff' },
  2048: { bg: '#8E44AD', fg: '#ffffff' },
}
const styleFor = (v: number) => TILE_STYLE[v] ?? { bg: '#3E2352', fg: '#ffffff' }

const Rock = () => (
  <svg viewBox="0 0 24 24" width="60%" height="60%" aria-hidden="true">
    <path d="M4 17l3-8 4-3 5 1 4 6-2 5H6z" fill="#8A93AD" />
    <path d="M7 9l4 3 5-5M11 12l-2 6" stroke="#6B7390" strokeWidth="1.2" fill="none" />
  </svg>
)

export function G2048Game({ level, initial, paused, onChange, onWin, color }: GameProps<G2048Save>) {
  const spec = useMemo(() => levelSpec(level), [level])
  const n = spec.size
  const start = (): State => ({ tiles: initialTiles(spec), spawns: 2, score: 0, over: false })
  const [state, setState] = useState<State>(() => {
    if (!initial?.tiles) return start()
    reserveIds(initial.tiles)
    return { ...initial, over: false }
  })
  const [history, setHistory] = useState<State[]>([])
  const best = state.tiles.reduce((m, t) => Math.max(m, t.v), 0)
  const won = best >= spec.target

  const onWinRef = useRef(onWin)
  useLayoutEffect(() => {
    onWinRef.current = onWin
  }, [onWin])
  useEffect(() => {
    if (!won) return
    const t = setTimeout(() => onWinRef.current(), 700)
    return () => clearTimeout(t)
  }, [won])

  const move = (dir: Dir) => {
    if (won || paused || state.over) return
    const res = slide(spec, state.tiles, dir)
    if (!res) return
    const added = spawn(spec, res.tiles, state.spawns)
    const tiles = added ? [...res.tiles, added] : res.tiles
    const next: State = { tiles, spawns: state.spawns + 1, score: state.score + res.gained, over: !canMove(spec, tiles) }
    setHistory((h) => [...h.slice(-49), state])
    setState(next)
    onChange({ tiles: next.tiles, spawns: next.spawns, score: next.score })
  }

  const undo = () => {
    if (!history.length || won) return
    const prev = history[history.length - 1]
    setHistory((h) => h.slice(0, -1))
    setState(prev)
    onChange({ tiles: prev.tiles, spawns: prev.spawns, score: prev.score })
  }

  const retry = () => {
    const s = start()
    setHistory([])
    setState(s)
    onChange({ tiles: s.tiles, spawns: s.spawns, score: s.score })
  }

  // Keyboard arrows (computer).
  const moveRef = useRef(move)
  useLayoutEffect(() => {
    moveRef.current = move
  })
  useEffect(() => {
    const keys: Record<string, Dir> = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' }
    const onKey = (e: KeyboardEvent) => {
      if (keys[e.key]) {
        e.preventDefault()
        moveRef.current(keys[e.key])
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // Swipes.
  const swipe = useRef<{ x: number; y: number } | null>(null)
  const onPointerDown = (e: React.PointerEvent) => {
    swipe.current = { x: e.clientX, y: e.clientY }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const onPointerUp = (e: React.PointerEvent) => {
    const s = swipe.current
    swipe.current = null
    if (!s) return
    const dx = e.clientX - s.x
    const dy = e.clientY - s.y
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return
    move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up')
  }

  // Board geometry in % so it scales with the screen.
  const gap = n === 4 ? 3 : 2.6
  const cell = (100 - gap * (n + 1)) / n
  const pos = (k: number) => `${gap + k * (cell + gap)}%`
  const fontFor = (v: number) => {
    const digits = String(v).length
    const base = n === 4 ? 9.5 : 7.6
    return `calc(min(100vw, 420px) * ${(base - Math.max(0, digits - 2) * 1.4) / 100})`
  }

  return (
    <>
      <div className="g2-wrap">
        <div className="g2-head">
          <div className="g2-goal">
            <span>Objectif</span>
            <strong style={{ background: styleFor(spec.target).bg, color: styleFor(spec.target).fg }}>{spec.target}</strong>
          </div>
          <div className="g2-score">
            <span>Score</span>
            <strong>{state.score}</strong>
          </div>
        </div>
        <div
          className="g2-board"
          style={{ filter: paused ? 'blur(10px)' : undefined }}
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
          onPointerCancel={() => (swipe.current = null)}
        >
          {Array.from({ length: n * n }, (_, i) => (
            <div
              key={`bg${i}`}
              className={`g2-slot${spec.rocks.includes(i) ? ' is-rock' : ''}`}
              style={{ left: pos(i % n), top: pos(Math.floor(i / n)), width: `${cell}%`, height: `${cell}%` }}
            >
              {spec.rocks.includes(i) && <Rock />}
            </div>
          ))}
          {state.tiles.map((t) => {
            const s = styleFor(t.v)
            return (
              <motion.div
                key={t.id}
                className="g2-tile"
                initial={t.fresh ? { scale: 0, left: pos(t.c), top: pos(t.r) } : t.merged ? { scale: 1.18, left: pos(t.c), top: pos(t.r) } : false}
                animate={{ scale: 1, left: pos(t.c), top: pos(t.r) }}
                transition={{ type: 'tween', duration: 0.11, ease: 'easeOut' }}
                style={{ width: `${cell}%`, height: `${cell}%`, background: s.bg, color: s.fg, fontSize: fontFor(t.v) }}
              >
                {t.v}
              </motion.div>
            )
          })}
        </div>
        <p className="g2-help">Fais glisser pour assembler les tuiles identiques.</p>
      </div>

      <div className="toolbar" style={{ justifyContent: 'center' }}>
        <button className="tool" onClick={undo} disabled={!history.length || won}>
          <Undo />
          Annuler
        </button>
      </div>

      <AnimatePresence>
        {state.over && !won && (
          <motion.div className="overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div className="sheet" initial={{ y: 200 }} animate={{ y: 0 }} exit={{ y: 200 }} transition={{ type: 'spring', stiffness: 380, damping: 32 }}>
              <h2>Plus de place !</h2>
              <p className="sub">Tu es arrivée à {best}. Annule quelques coups ou recommence.</p>
              <button className="primary-btn" style={{ background: color }} onClick={retry}>
                Recommencer
              </button>
              <button className="secondary-btn" onClick={undo} disabled={!history.length}>
                Annuler le dernier coup
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
